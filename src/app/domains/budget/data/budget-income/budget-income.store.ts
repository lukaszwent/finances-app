import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { formatLocalIsoDate } from '@finances-app/shared/util-date/format-local-iso-date/format-local-iso-date';
import { shiftYearMonth } from '@finances-app/shared/util-date/shift-year-month/shift-year-month';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { calculateHouseholdRatio } from '../../util-ratio/calculate-household-ratio/calculate-household-ratio';
import { CustomShareBasisPointsMap, RatioMode } from '../../util-ratio/ratio.types';
import {
    toCopiedRecurringIncomes,
    toMonthlyIncomeEntity,
    toMonthlySettingsEntity,
} from '../budget-income-mappers/budget-income-mappers';
import { BudgetIncomeRepository } from '../budget-income.repository';
import {
    BudgetIncomeState,
    MemberIncomeSummary,
    MonthlyIncome,
    SaveMonthlyIncomeInput,
} from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';

@Service()
export class BudgetIncomeStore {
    private readonly repository = inject(BudgetIncomeRepository);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly householdStore = inject(HouseholdDirectoryStore);
    private readonly getNow = inject(CURRENT_DATE_PROVIDER);

    private readonly _state = signal<BudgetIncomeState>({ status: 'idle' });
    private readonly _incomes = signal<readonly MonthlyIncome[]>([]);
    private readonly _settings = signal<Nullable<MonthlySettings>>(null);
    private readonly _previousMonthRecurringCount = signal(0);

    private loadVersion = 0;
    private loadedMonth: Nullable<YearMonth> = null;
    private inFlightMonth: Nullable<YearMonth> = null;
    private inFlightLoad: Nullable<Promise<void>> = null;

    public readonly state = this._state.asReadonly();
    public readonly incomes = this._incomes.asReadonly();
    public readonly settings = this._settings.asReadonly();
    public readonly activeMonth = this.activeMonthStore.activeMonth;
    public readonly ratio = computed(() => this.computeRatio());
    public readonly memberSummaries = computed<readonly MemberIncomeSummary[]>(() =>
        this.buildMemberSummaries(),
    );
    public readonly canCopyFromPreviousMonth = computed(
        () =>
            this._state().status === 'success' &&
            this._incomes().length === 0 &&
            this._previousMonthRecurringCount() > 0,
    );

    constructor() {
        effect(() => {
            const month = this.activeMonthStore.activeMonth();

            untracked(() => {
                void this.loadMonth(month, false);
            });
        });
    }

    public async ensureLoaded(): Promise<void> {
        return this.loadMonth(this.activeMonthStore.activeMonth(), false);
    }

    public async reload(): Promise<void> {
        return this.loadMonth(this.activeMonthStore.activeMonth(), true);
    }

    public async saveIncome(input: SaveMonthlyIncomeInput): Promise<MonthlyIncome> {
        const existing = input.id
            ? this._incomes().find((item) => item.id === input.id)
            : undefined;
        const income = toMonthlyIncomeEntity(input, existing, this.getNow().getTime());

        await this.repository.saveIncome(income);

        if (input.yearMonth === this.activeMonthStore.activeMonth()) {
            await this.refreshCurrentMonth(input.yearMonth);
        }

        return income;
    }

    public async deleteIncome(id: string): Promise<void> {
        const target = this._incomes().find((item) => item.id === id);

        if (!target) {
            throw new Error('Nie znaleziono dochodu.');
        }

        await this.repository.softDeleteIncome(target.id, this.getNow().getTime());
        await this.refreshCurrentMonth(this.activeMonthStore.activeMonth());
    }

    public async toggleReceived(id: string): Promise<MonthlyIncome> {
        const target = this._incomes().find((item) => item.id === id);

        if (!target) {
            throw new Error('Nie znaleziono dochodu.');
        }

        const nowDate = this.getNow();
        const updated: MonthlyIncome = {
            ...target,
            receivedAt: target.receivedAt === null ? formatLocalIsoDate(nowDate) : null,
            updatedAt: nowDate.getTime(),
        };

        await this.repository.saveIncome(updated);
        await this.refreshCurrentMonth(this.activeMonthStore.activeMonth());

        return updated;
    }

    public async copyRecurringFromPreviousMonth(): Promise<number> {
        const currentMonth = this.activeMonthStore.activeMonth();

        if (this._incomes().length > 0) {
            return 0;
        }

        const previousIncomes = await this.repository.getIncomesByMonth(
            shiftYearMonth(currentMonth, -1),
        );
        const copied = toCopiedRecurringIncomes(
            previousIncomes,
            currentMonth,
            this.getNow().getTime(),
        );

        if (copied.length === 0) {
            return 0;
        }

        await this.repository.saveIncomes(copied);
        await this.refreshCurrentMonth(currentMonth);

        return copied.length;
    }

    public async setRatioMode(
        mode: RatioMode,
        customShareBasisPointsByMemberId?: Nullable<CustomShareBasisPointsMap>,
    ): Promise<MonthlySettings> {
        const currentMonth = this.activeMonthStore.activeMonth();
        const nextSettings = toMonthlySettingsEntity({
            yearMonth: currentMonth,
            mode,
            memberIds: this.householdStore.members().map((member) => member.id),
            requestedCustomShares: customShareBasisPointsByMemberId,
            existing: this._settings(),
            now: this.getNow().getTime(),
        });

        await this.repository.saveSettings(nextSettings);

        if (this.activeMonthStore.activeMonth() === currentMonth) {
            this._settings.set(nextSettings);
        }

        return nextSettings;
    }

    private loadMonth(month: YearMonth, force: boolean): Promise<void> {
        if (
            !force &&
            this.loadedMonth === month &&
            (this._state().status === 'success' || this._state().status === 'error')
        ) {
            return Promise.resolve();
        }

        if (!force && this.inFlightLoad && this.inFlightMonth === month) {
            return this.inFlightLoad;
        }

        const version = ++this.loadVersion;

        this.inFlightMonth = month;
        this._state.set({ status: 'loading' });

        const loadPromise = this.performLoad(month, version);

        this.inFlightLoad = loadPromise;

        return loadPromise;
    }

    private async performLoad(month: YearMonth, version: number): Promise<void> {
        try {
            const [incomes, settings, previousIncomes] = await this.fetchMonthBundle(month);

            if (version !== this.loadVersion) {
                return;
            }

            this.applyMonthData(month, incomes, settings ?? null, previousIncomes);
            this._state.set({ status: 'success' });
        } catch (error: unknown) {
            if (version !== this.loadVersion) {
                return;
            }

            const message =
                error instanceof Error ? error.message : 'Nie udało się wczytać dochodów.';

            this.loadedMonth = month;
            this._state.set({ status: 'error', message });
        } finally {
            if (version === this.loadVersion) {
                this.inFlightLoad = null;
                this.inFlightMonth = null;
            }
        }
    }

    private async refreshCurrentMonth(month: YearMonth): Promise<void> {
        const version = ++this.loadVersion;
        const [incomes, settings, previousIncomes] = await this.fetchMonthBundle(month);

        if (version !== this.loadVersion) {
            return;
        }

        this.applyMonthData(month, incomes, settings ?? null, previousIncomes);
        this._state.set({ status: 'success' });
    }

    private fetchMonthBundle(month: YearMonth) {
        return Promise.all([
            this.repository.getIncomesByMonth(month),
            this.repository.getSettingsByMonth(month),
            this.repository.getIncomesByMonth(shiftYearMonth(month, -1)),
        ]);
    }

    private applyMonthData(
        month: YearMonth,
        incomes: readonly MonthlyIncome[],
        settings: Nullable<MonthlySettings>,
        previousIncomes: readonly MonthlyIncome[],
    ): void {
        this.loadedMonth = month;
        this._incomes.set(incomes);
        this._settings.set(settings);
        this._previousMonthRecurringCount.set(
            previousIncomes.filter((item) => item.isRecurringDefault).length,
        );
    }

    private computeRatio() {
        const settings = this._settings();
        const incomes = this._incomes();
        const members = this.householdStore.members().map((member) => ({
            memberId: member.id,
            incomeCents: incomes
                .filter((income) => income.memberId === member.id)
                .reduce((sum, income) => sum + income.amountCents, 0),
        }));

        return calculateHouseholdRatio({
            mode: settings?.ratioMode ?? 'BY_INCOME',
            members,
            customShareBasisPointsByMemberId: settings?.customShareBasisPointsByMemberId ?? null,
        });
    }

    private buildMemberSummaries(): readonly MemberIncomeSummary[] {
        const incomes = this._incomes();
        const sharesByMemberId = new Map(
            this.ratio().shares.map((share) => [share.memberId, share]),
        );

        return this.householdStore.members().map((member) => {
            const memberIncomes = incomes.filter((income) => income.memberId === member.id);
            const share = sharesByMemberId.get(member.id);

            return {
                member,
                incomes: memberIncomes,
                totalCents: share?.incomeCents ?? 0,
                shareBasisPoints: share?.shareBasisPoints ?? 0,
                weight: share?.weight ?? 0,
            };
        });
    }
}
