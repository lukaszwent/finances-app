import { effect, inject, Service, signal, untracked } from '@angular/core';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { createEntityMeta } from '@finances-app/shared/data/create-entity-meta/create-entity-meta';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { generateMonthObligations } from '../../util-obligations/generate-month-obligations/generate-month-obligations';
import {
    ConfirmedHistoryEntry,
    PayerAssignmentMode,
} from '../../util-obligations/obligation-planning.types';
import {
    MonthlyObligation,
    ObligationsState,
    UpdateObligationAmountInput,
} from '../monthly-obligation.model';
import { ObligationTemplate, SaveObligationTemplateInput } from '../obligation-template.model';
import { ObligationsRepository } from '../obligations.repository';

const CONFIRMED_HISTORY_LIMIT = 3;
const MIN_DUE_DAY = 1;
const MAX_DUE_DAY = 31;

@Service()
export class ObligationsStore {
    private readonly repository = inject(ObligationsRepository);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly getNow = inject(CURRENT_DATE_PROVIDER);

    private readonly _state = signal<ObligationsState>({ status: 'idle' });
    private readonly _templates = signal<readonly ObligationTemplate[]>([]);
    private readonly _monthlyObligations = signal<readonly MonthlyObligation[]>([]);
    private loadedMonth: Nullable<YearMonth> = null;
    private inFlightMonth: Nullable<YearMonth> = null;
    private inFlightLoad: Nullable<Promise<void>> = null;
    private loadToken = 0;

    public readonly activeMonth = this.activeMonthStore.activeMonth;
    public readonly state = this._state.asReadonly();
    public readonly templates = this._templates.asReadonly();
    public readonly monthlyObligations = this._monthlyObligations.asReadonly();

    constructor() {
        effect(() => {
            const month = this.activeMonthStore.activeMonth();

            untracked(() => {
                void this.ensureLoadedForMonth(month);
            });
        });
    }

    public async ensureLoaded(): Promise<void> {
        return this.ensureLoadedForMonth(this.activeMonthStore.activeMonth());
    }

    public async reload(): Promise<void> {
        return this.loadMonth(this.activeMonthStore.activeMonth());
    }

    public async saveTemplate(input: SaveObligationTemplateInput): Promise<ObligationTemplate> {
        const template = this.buildTemplateEntity(input);

        await this.repository.saveTemplate(template);
        await this.loadMonth(this.activeMonthStore.activeMonth());

        return template;
    }

    public async deleteTemplate(id: string): Promise<void> {
        const target = this._templates().find((item) => item.id === id);

        if (!target) {
            throw new Error('Nie znaleziono szablonu zobowiązania.');
        }

        const now = this.getNow().getTime();

        await this.repository.softDeleteTemplate(target.id, now);
        this._templates.update((items) => items.filter((item) => item.id !== target.id));
    }

    public async updateObligationAmount(
        input: UpdateObligationAmountInput,
    ): Promise<MonthlyObligation> {
        this.assertValidAmountCents(input.amountCents);

        const target = this.requireMonthlyObligation(input.obligationId);
        const now = this.getNow().getTime();
        const nextStatus = input.amountStatus ?? 'CONFIRMED';
        const updatedObligation: MonthlyObligation = {
            ...target,
            plannedAmountCents: input.amountCents,
            actualAmountCents: nextStatus === 'CONFIRMED' ? input.amountCents : null,
            amountStatus: nextStatus,
            updatedAt: now,
        };

        await this.repository.saveMonthlyObligation(updatedObligation);

        if (input.scope === 'CURRENT_AND_FUTURE_TEMPLATE' && target.templateId) {
            await this.updateTemplateDefaultAmount(target.templateId, input.amountCents, now);
        }

        this.replaceMonthlyObligation(updatedObligation);

        return updatedObligation;
    }

    public async activateSkippedObligation(
        obligationId: string,
        amountCents?: number,
    ): Promise<MonthlyObligation> {
        const target = this.requireMonthlyObligation(obligationId);

        if (target.amountStatus !== 'SKIPPED_CYCLE') {
            throw new Error('Ten cykl jest już aktywny.');
        }

        const template = target.templateId
            ? this._templates().find((item) => item.id === target.templateId)
            : undefined;
        const nextAmount = amountCents ?? template?.defaultAmountCents ?? target.plannedAmountCents;

        this.assertValidAmountCents(nextAmount);

        const updated: MonthlyObligation = {
            ...target,
            plannedAmountCents: nextAmount,
            actualAmountCents: null,
            amountStatus: 'ESTIMATED',
            updatedAt: this.getNow().getTime(),
        };

        await this.repository.saveMonthlyObligation(updated);
        this.replaceMonthlyObligation(updated);

        return updated;
    }

    public async updateObligationAssignment(
        obligationId: string,
        payerMode: PayerAssignmentMode,
        assignedMemberId: Nullable<string>,
    ): Promise<MonthlyObligation> {
        if (payerMode === 'PINNED_MEMBER' && !assignedMemberId) {
            throw new Error('Wybierz domownika dla przypisanego zobowiązania.');
        }

        const target = this.requireMonthlyObligation(obligationId);
        const updated: MonthlyObligation = {
            ...target,
            payerMode,
            assignedMemberId: payerMode === 'PINNED_MEMBER' ? assignedMemberId : null,
            updatedAt: this.getNow().getTime(),
        };

        await this.repository.saveMonthlyObligation(updated);
        this.replaceMonthlyObligation(updated);

        return updated;
    }

    private async ensureLoadedForMonth(month: YearMonth): Promise<void> {
        if (
            this.loadedMonth === month &&
            (this._state().status === 'success' || this._state().status === 'error')
        ) {
            return;
        }

        if (this.inFlightLoad && this.inFlightMonth === month) {
            return this.inFlightLoad;
        }

        return this.loadMonth(month);
    }

    private async loadMonth(month: YearMonth): Promise<void> {
        const token = ++this.loadToken;

        this.inFlightMonth = month;
        this._state.set({ status: 'loading' });

        const loadPromise = this.performLoad(month, token);

        this.inFlightLoad = loadPromise;

        try {
            await loadPromise;
        } finally {
            if (this.inFlightLoad === loadPromise) {
                this.inFlightLoad = null;
                this.inFlightMonth = null;
            }
        }
    }

    private async performLoad(month: YearMonth, token: number): Promise<void> {
        try {
            const [templates, existing] = await Promise.all([
                this.repository.getActiveTemplates(),
                this.repository.getMonthlyObligations(month),
            ]);

            if (token !== this.loadToken) {
                return;
            }

            const history = await this.loadConfirmedHistoryForMissingTemplates(
                templates,
                existing,
                month,
            );

            if (token !== this.loadToken) {
                return;
            }

            const drafts = generateMonthObligations(templates, month, existing, history);
            let currentMonthly = existing;

            if (drafts.length > 0) {
                const now = this.getNow().getTime();
                const createdEntities: MonthlyObligation[] = drafts.map((draft) => ({
                    ...createEntityMeta(now),
                    ...draft,
                }));

                await this.repository.saveMonthlyObligations(createdEntities);

                if (token !== this.loadToken) {
                    return;
                }

                currentMonthly = await this.repository.getMonthlyObligations(month);
            }

            if (token !== this.loadToken) {
                return;
            }

            this._templates.set(templates);
            this._monthlyObligations.set(currentMonthly);
            this.loadedMonth = month;
            this._state.set({ status: 'success' });
        } catch (error: unknown) {
            if (token !== this.loadToken) {
                return;
            }

            const message =
                error instanceof Error ? error.message : 'Nie udało się wczytać zobowiązań.';

            this.loadedMonth = month;
            this._state.set({ status: 'error', message });
        }
    }

    private async loadConfirmedHistoryForMissingTemplates(
        templates: readonly ObligationTemplate[],
        existing: readonly MonthlyObligation[],
        month: YearMonth,
    ): Promise<ConfirmedHistoryEntry[]> {
        const existingTemplateIds = new Set(
            existing
                .map((item) => item.templateId)
                .filter((templateId): templateId is string => templateId !== null),
        );
        const candidates = templates.filter(
            (template) =>
                template.isActive &&
                template.activeFromMonth <= month &&
                template.variableStrategy === 'ESTIMATE_THEN_ACTUAL' &&
                !existingTemplateIds.has(template.id),
        );

        if (candidates.length === 0) {
            return [];
        }

        const groups = await Promise.all(
            candidates.map((template) =>
                this.repository.getConfirmedHistoryByTemplate(
                    template.id,
                    month,
                    CONFIRMED_HISTORY_LIMIT,
                ),
            ),
        );

        return groups.flat().map((entry) => ({
            templateId: entry.templateId ?? '',
            yearMonth: entry.yearMonth,
            plannedAmountCents: entry.plannedAmountCents,
            actualAmountCents: entry.actualAmountCents,
            amountStatus: entry.amountStatus,
        }));
    }

    private buildTemplateEntity(input: SaveObligationTemplateInput): ObligationTemplate {
        const name = this.requireNonEmpty(input.name, 'Nazwa zobowiązania jest wymagana.');
        const categoryId = this.requireNonEmpty(input.categoryId, 'Wybierz kategorię.');
        const paymentDestinationId = this.requireNonEmpty(
            input.paymentDestinationId,
            'Wybierz miejsce płatności.',
        );

        this.assertValidAmountCents(input.defaultAmountCents);

        const dueDayOfMonth = Math.trunc(input.dueDayOfMonth);

        if (dueDayOfMonth < MIN_DUE_DAY || dueDayOfMonth > MAX_DUE_DAY) {
            throw new Error('Dzień płatności musi być liczbą od 1 do 31.');
        }

        const isVariable = input.kind === 'VARIABLE_BILL';
        const billingCycle = isVariable ? input.billingCycle : 'MONTHLY';
        const variableStrategy = isVariable ? input.variableStrategy : 'NONE';
        const payerAssignmentMode: PayerAssignmentMode =
            input.kind === 'JOINT_POOL' || variableStrategy === 'MONTHLY_RESERVE'
                ? 'JOINT_ACCOUNT'
                : input.payerAssignmentMode;
        const pinnedMemberId =
            payerAssignmentMode === 'PINNED_MEMBER' ? input.pinnedMemberId : null;

        if (payerAssignmentMode === 'PINNED_MEMBER' && !pinnedMemberId) {
            throw new Error('Wybierz domownika dla przypisanego zobowiązania.');
        }

        const now = this.getNow().getTime();
        const existing = input.id
            ? this._templates().find((item) => item.id === input.id)
            : undefined;
        const base = existing ? { ...existing, updatedAt: now } : createEntityMeta(now);

        return {
            ...base,
            name,
            categoryId,
            kind: input.kind,
            defaultAmountCents: input.defaultAmountCents,
            dueDayOfMonth,
            paymentDestinationId,
            payerAssignmentMode,
            pinnedMemberId,
            billingCycle,
            variableStrategy,
            isActive: input.isActive,
            activeFromMonth: input.activeFromMonth,
        };
    }

    private async updateTemplateDefaultAmount(
        templateId: string,
        amountCents: number,
        now: number,
    ): Promise<void> {
        const template = this._templates().find((item) => item.id === templateId);

        if (!template) {
            return;
        }

        const updatedTemplate: ObligationTemplate = {
            ...template,
            defaultAmountCents: amountCents,
            updatedAt: now,
        };

        await this.repository.saveTemplate(updatedTemplate);
        this._templates.update((items) =>
            items.map((item) => (item.id === updatedTemplate.id ? updatedTemplate : item)),
        );
    }

    private replaceMonthlyObligation(updated: MonthlyObligation): void {
        this._monthlyObligations.update((items) =>
            items
                .map((item) => (item.id === updated.id ? updated : item))
                .sort(
                    (a, b) =>
                        a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name, 'pl-PL'),
                ),
        );
    }

    private requireMonthlyObligation(obligationId: string): MonthlyObligation {
        const target = this._monthlyObligations().find((item) => item.id === obligationId);

        if (!target) {
            throw new Error('Nie znaleziono pozycji w planie miesiąca.');
        }

        return target;
    }

    private assertValidAmountCents(amountCents: number): void {
        if (!Number.isInteger(amountCents) || amountCents < 0) {
            throw new Error('Kwota musi być nieujemną liczbą całkowitą groszy.');
        }
    }

    private requireNonEmpty(value: string, message: string): string {
        const trimmed = value.trim();

        if (!trimmed) {
            throw new Error(message);
        }

        return trimmed;
    }
}
