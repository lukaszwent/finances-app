import { describe, expect, it } from 'vitest';
import { ConfirmedHistoryEntry, PlannableObligationTemplate } from '../obligation-planning.types';
import { estimateVariableBill } from './estimate-variable-bill';

const BASE_TEMPLATE: PlannableObligationTemplate = {
    id: 'tpl-elec',
    name: 'Prąd (PGE)',
    categoryId: 'cat-utilities',
    kind: 'VARIABLE_BILL',
    defaultAmountCents: 30_000,
    dueDayOfMonth: 15,
    paymentDestinationId: 'dest-pge',
    payerAssignmentMode: 'AUTO_OPTIMAL',
    pinnedMemberId: null,
    billingCycle: 'MONTHLY',
    variableStrategy: 'ESTIMATE_THEN_ACTUAL',
    isActive: true,
    activeFromMonth: '2026-01',
};

describe('estimateVariableBill', () => {
    it('returns rounded arithmetic mean of up to 3 most recent confirmed bills for ESTIMATE_THEN_ACTUAL', () => {
        const history: ConfirmedHistoryEntry[] = [
            {
                templateId: 'tpl-elec',
                yearMonth: '2025-12',
                plannedAmountCents: 10_000,
                actualAmountCents: 99_900,
                amountStatus: 'CONFIRMED',
            },
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-02',
                plannedAmountCents: 25_000,
                actualAmountCents: 20_001,
                amountStatus: 'CONFIRMED',
            },
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-03',
                plannedAmountCents: 25_000,
                actualAmountCents: null,
                amountStatus: 'CONFIRMED',
            },
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-01',
                plannedAmountCents: 20_000,
                actualAmountCents: 20_001,
                amountStatus: 'CONFIRMED',
            },
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-04',
                plannedAmountCents: 88_800,
                actualAmountCents: 88_800,
                amountStatus: 'ESTIMATED',
            },
            {
                templateId: 'other-tpl',
                yearMonth: '2026-03',
                plannedAmountCents: 99_900,
                actualAmountCents: 99_900,
                amountStatus: 'CONFIRMED',
            },
        ];

        // Most recent 3 confirmed for tpl-elec: 2026-03 (25000), 2026-02 (20001), 2026-01 (20001)
        // Mean = (25000 + 20001 + 20001) / 3 = 65002 / 3 = 21667.333... -> 21667
        const result = estimateVariableBill(BASE_TEMPLATE, '2026-04', history);

        expect(result).toEqual({
            plannedAmountCents: 21_667,
            amountStatus: 'ESTIMATED',
        });
    });

    it('falls back to defaultAmountCents with ESTIMATED status when no confirmed history exists', () => {
        const result = estimateVariableBill(BASE_TEMPLATE, '2026-04', [
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-03',
                plannedAmountCents: 42_000,
                actualAmountCents: null,
                amountStatus: 'ESTIMATED',
            },
        ]);

        expect(result).toEqual({
            plannedAmountCents: 30_000,
            amountStatus: 'ESTIMATED',
        });
    });

    it.each([
        {
            label: 'MONTHLY is always active',
            billingCycle: 'MONTHLY' as const,
            activeFromMonth: '2026-01' as const,
            targetMonth: '2026-02' as const,
            expected: { plannedAmountCents: 30_000, amountStatus: 'ESTIMATED' as const },
        },
        {
            label: 'BIMONTHLY is active on even month offset',
            billingCycle: 'BIMONTHLY' as const,
            activeFromMonth: '2026-01' as const,
            targetMonth: '2026-03' as const,
            expected: { plannedAmountCents: 30_000, amountStatus: 'ESTIMATED' as const },
        },
        {
            label: 'BIMONTHLY is skipped on odd month offset',
            billingCycle: 'BIMONTHLY' as const,
            activeFromMonth: '2026-01' as const,
            targetMonth: '2026-02' as const,
            expected: { plannedAmountCents: 0, amountStatus: 'SKIPPED_CYCLE' as const },
        },
        {
            label: 'QUARTERLY is active on multiples of 3',
            billingCycle: 'QUARTERLY' as const,
            activeFromMonth: '2025-11' as const,
            targetMonth: '2026-02' as const,
            expected: { plannedAmountCents: 30_000, amountStatus: 'ESTIMATED' as const },
        },
        {
            label: 'QUARTERLY is skipped off-cycle',
            billingCycle: 'QUARTERLY' as const,
            activeFromMonth: '2025-11' as const,
            targetMonth: '2026-01' as const,
            expected: { plannedAmountCents: 0, amountStatus: 'SKIPPED_CYCLE' as const },
        },
        {
            label: 'IRREGULAR defaults to skipped cycle until manually activated',
            billingCycle: 'IRREGULAR' as const,
            activeFromMonth: '2026-01' as const,
            targetMonth: '2026-01' as const,
            expected: { plannedAmountCents: 0, amountStatus: 'SKIPPED_CYCLE' as const },
        },
    ])(
        'handles INVOICE_ONLY when $label',
        ({ billingCycle, activeFromMonth, targetMonth, expected }) => {
            const template: PlannableObligationTemplate = {
                ...BASE_TEMPLATE,
                billingCycle,
                activeFromMonth,
                variableStrategy: 'INVOICE_ONLY',
            };

            expect(estimateVariableBill(template, targetMonth, [])).toEqual(expected);
        },
    );

    it('returns defaultAmountCents as CONFIRMED for MONTHLY_RESERVE', () => {
        const template: PlannableObligationTemplate = {
            ...BASE_TEMPLATE,
            variableStrategy: 'MONTHLY_RESERVE',
            defaultAmountCents: 25_000,
        };

        expect(estimateVariableBill(template, '2026-04', [])).toEqual({
            plannedAmountCents: 25_000,
            amountStatus: 'CONFIRMED',
        });
    });

    it('returns defaultAmountCents as CONFIRMED for NONE strategy', () => {
        const template: PlannableObligationTemplate = {
            ...BASE_TEMPLATE,
            kind: 'FIXED_BILL',
            variableStrategy: 'NONE',
            defaultAmountCents: 350_000,
        };

        expect(estimateVariableBill(template, '2026-04', [])).toEqual({
            plannedAmountCents: 350_000,
            amountStatus: 'CONFIRMED',
        });
    });
});
