import { computed, effect, inject, Service, signal, untracked } from '@angular/core';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { createEntityMeta } from '@finances-app/shared/data/create-entity-meta/create-entity-meta';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { shiftYearMonth } from '@finances-app/shared/util-date/shift-year-month/shift-year-month';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { calculateHouseholdRatio } from '../../util-ratio/calculate-household-ratio/calculate-household-ratio';
import { RatioMode } from '../../util-ratio/ratio.types';
import { BudgetIncomeRepository } from '../budget-income.repository';
import { BudgetIncomeState, MonthlyIncome, SaveMonthlyIncomeInput } from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';

const MIN_DAY_OF_MONTH = 1;
const MAX_DAY_OF_MONTH = 31;
const TOTAL_BPS = 10_000;
const HALF_BPS = 5_000;

@Service()
export class BudgetIncomeStore {
    private readonly repository = inject(BudgetIncomeRepository);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly householdStore = inject(HouseholdDirectoryStore);
    private readonly getNow = inject(CURRENT_DATE_PROVIDER);

    private readonly _state = signal<BudgetIncomeState>({ status: 'idle' });
    private readonly _incomes = signal<readonly MonthlyIncome[]>([]);
    private readonly _settings = signal<MonthlySettings | null>(null);
    private readonly _previousMonthRecurringCount = signal(0);

    private loadVersion = 0;
    private loadedMonth: YearMonth | null = null;
    private inFlightMonth: YearMonth | null = null;
    private inFlightLoad: Promise<void> | null = null;

    public readonly state = this._state.asReadonly();
    public readonly incomes = this._incomes.asReadonly();
    public readonly settings = this._settings.asReadonly();
    public readonly activeMonth = this.activeMonthStore.activeMonth;

    public readonly member1Incomes = computed(() => this.filterIncomesForMemberIndex(0));
    public readonly member2Incomes = computed(() => this.filterIncomesForMemberIndex(1));

    public readonly member1TotalCents = computed(() => this.sumIncomeCents(this.member1Incomes()));
    public readonly member2TotalCents = computed(() => this.sumIncomeCents(this.member2Incomes()));

    public readonly ratio = computed(() => this.computeRatio());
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
        const title = this.requireNonEmpty(input.title, 'Podaj nazwę źródła dochodu.');
        const memberId = this.requireNonEmpty(input.memberId, 'Wybierz domownika.');

        this.assertValidAmount(input.amountCents);
        this.assertValidDay(input.expectedDayOfMonth);

        const now = this.getNow().getTime();
        const existing = input.id
            ? this._incomes().find((item) => item.id === input.id)
            : undefined;
        const income: MonthlyIncome = existing
            ? {
                  ...existing,
                  yearMonth: input.yearMonth,
                  memberId,
                  title,
                  amountCents: input.amountCents,
                  expectedDayOfMonth: input.expectedDayOfMonth,
                  isRecurringDefault: input.isRecurringDefault,
                  receivedAt:
                      input.receivedAt !== undefined ? input.receivedAt : existing.receivedAt,
                  updatedAt: now,
              }
            : {
                  ...createEntityMeta(now),
                  yearMonth: input.yearMonth,
                  memberId,
                  title,
                  amountCents: input.amountCents,
                  expectedDayOfMonth: input.expectedDayOfMonth,
                  isRecurringDefault: input.isRecurringDefault,
                  receivedAt: input.receivedAt ?? null,
              };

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
            receivedAt: target.receivedAt === null ? this.formatLocalIsoDate(nowDate) : null,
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

        const previousMonth = shiftYearMonth(currentMonth, -1);
        const previousIncomes = await this.repository.getIncomesByMonth(previousMonth);
        const recurring = previousIncomes.filter((item) => item.isRecurringDefault);

        if (recurring.length === 0) {
            return 0;
        }

        const now = this.getNow().getTime();
        const copied: MonthlyIncome[] = recurring.map((item) => ({
            ...createEntityMeta(now),
            yearMonth: currentMonth,
            memberId: item.memberId,
            title: item.title,
            amountCents: item.amountCents,
            expectedDayOfMonth: item.expectedDayOfMonth,
            isRecurringDefault: true,
            receivedAt: null,
        }));

        await this.repository.saveIncomes(copied);
        await this.refreshCurrentMonth(currentMonth);

        return copied.length;
    }

    public async setRatioMode(
        mode: RatioMode,
        customShareBpsMember1?: number | null,
    ): Promise<MonthlySettings> {
        const currentMonth = this.activeMonthStore.activeMonth();
        const existing = this._settings();
        const now = this.getNow().getTime();
        const normalizedCustomBps =
            mode === 'CUSTOM'
                ? this.normalizeCustomBps(
                      customShareBpsMember1 ?? existing?.customShareBpsMember1 ?? HALF_BPS,
                  )
                : null;
        const nextSettings: MonthlySettings = existing
            ? {
                  ...existing,
                  yearMonth: currentMonth,
                  ratioMode: mode,
                  customShareBpsMember1: normalizedCustomBps,
                  updatedAt: now,
              }
            : {
                  ...createEntityMeta(now),
                  yearMonth: currentMonth,
                  ratioMode: mode,
                  customShareBpsMember1: normalizedCustomBps,
              };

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
            const previousMonth = shiftYearMonth(month, -1);
            const [incomes, settings, previousIncomes] = await Promise.all([
                this.repository.getIncomesByMonth(month),
                this.repository.getSettingsByMonth(month),
                this.repository.getIncomesByMonth(previousMonth),
            ]);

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
        const previousMonth = shiftYearMonth(month, -1);
        const [incomes, settings, previousIncomes] = await Promise.all([
            this.repository.getIncomesByMonth(month),
            this.repository.getSettingsByMonth(month),
            this.repository.getIncomesByMonth(previousMonth),
        ]);

        if (version !== this.loadVersion) {
            return;
        }

        this.applyMonthData(month, incomes, settings ?? null, previousIncomes);
        this._state.set({ status: 'success' });
    }

    private applyMonthData(
        month: YearMonth,
        incomes: readonly MonthlyIncome[],
        settings: MonthlySettings | null,
        previousIncomes: readonly MonthlyIncome[],
    ): void {
        this.loadedMonth = month;
        this._incomes.set(incomes);
        this._settings.set(settings);
        this._previousMonthRecurringCount.set(
            previousIncomes.filter((item) => item.isRecurringDefault).length,
        );
    }

    private filterIncomesForMemberIndex(index: number): readonly MonthlyIncome[] {
        const member = this.householdStore.members()[index];

        if (!member) {
            return [];
        }

        return this._incomes().filter((income) => income.memberId === member.id);
    }

    private sumIncomeCents(incomes: readonly MonthlyIncome[]): MoneyCents {
        return incomes.reduce((sum, income) => sum + income.amountCents, 0);
    }

    private computeRatio() {
        const settings = this._settings();

        return calculateHouseholdRatio({
            mode: settings?.ratioMode ?? 'BY_INCOME',
            member1IncomeCents: this.member1TotalCents(),
            member2IncomeCents: this.member2TotalCents(),
            customShareBpsMember1: settings?.customShareBpsMember1 ?? null,
        });
    }

    private requireNonEmpty(value: string, message: string): string {
        const trimmed = value.trim();

        if (!trimmed) {
            throw new Error(message);
        }

        return trimmed;
    }

    private assertValidAmount(amountCents: MoneyCents): void {
        if (!Number.isInteger(amountCents) || amountCents < 0) {
            throw new Error('Kwota dochodu musi być nieujemną liczbą całkowitą groszy.');
        }
    }

    private assertValidDay(day: number): void {
        if (!Number.isInteger(day) || day < MIN_DAY_OF_MONTH || day > MAX_DAY_OF_MONTH) {
            throw new Error('Dzień miesiąca musi mieścić się w przedziale 1–31.');
        }
    }

    private normalizeCustomBps(value: number): number {
        if (!Number.isFinite(value)) {
            throw new Error('Nieprawidłowa wartość udziału.');
        }

        return Math.min(TOTAL_BPS, Math.max(0, Math.round(value)));
    }

    private formatLocalIsoDate(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        return `${year}-${month}-${day}`;
    }
}
