import { describe, expect, it } from 'vitest';
import { ConfirmedHistoryEntry, PlannableObligationTemplate } from '../obligation-planning.types';
import { generateMonthObligations } from './generate-month-obligations';

const FIXED_TEMPLATE: PlannableObligationTemplate = {
    id: 'tpl-mortgage',
    name: 'Kredyt hipoteczny',
    categoryId: 'cat-housing',
    kind: 'FIXED_BILL',
    defaultAmountCents: 320_000,
    dueDayOfMonth: 31,
    paymentDestinationId: 'dest-bank',
    payerAssignmentMode: 'PINNED_MEMBER',
    pinnedMemberId: 'member-1',
    billingCycle: 'MONTHLY',
    variableStrategy: 'NONE',
    isActive: true,
    activeFromMonth: '2026-01',
};

const POOL_TEMPLATE: PlannableObligationTemplate = {
    id: 'tpl-food',
    name: 'Jedzenie i dom',
    categoryId: 'cat-food',
    kind: 'JOINT_POOL',
    defaultAmountCents: 200_000,
    dueDayOfMonth: 1,
    paymentDestinationId: 'dest-joint',
    payerAssignmentMode: 'AUTO_OPTIMAL',
    pinnedMemberId: 'member-1',
    billingCycle: 'MONTHLY',
    variableStrategy: 'NONE',
    isActive: true,
    activeFromMonth: '2026-01',
};

const RESERVE_TEMPLATE: PlannableObligationTemplate = {
    id: 'tpl-elec-reserve',
    name: 'Rezerwa na prąd',
    categoryId: 'cat-utilities',
    kind: 'VARIABLE_BILL',
    defaultAmountCents: 30_000,
    dueDayOfMonth: 5,
    paymentDestinationId: 'dest-joint',
    payerAssignmentMode: 'PINNED_MEMBER',
    pinnedMemberId: 'member-2',
    billingCycle: 'MONTHLY',
    variableStrategy: 'MONTHLY_RESERVE',
    isActive: true,
    activeFromMonth: '2026-02',
};

describe('generateMonthObligations', () => {
    it('filters inactive and future templates, clamps due day, and enforces joint payer mode', () => {
        const inactive: PlannableObligationTemplate = {
            ...FIXED_TEMPLATE,
            id: 'tpl-inactive',
            isActive: false,
        };
        const future: PlannableObligationTemplate = {
            ...FIXED_TEMPLATE,
            id: 'tpl-future',
            activeFromMonth: '2026-03',
        };

        const drafts = generateMonthObligations(
            [FIXED_TEMPLATE, POOL_TEMPLATE, RESERVE_TEMPLATE, inactive, future],
            '2026-02',
            [],
            [],
        );

        expect(drafts).toHaveLength(3);
        expect(drafts[0]).toEqual({
            yearMonth: '2026-02',
            templateId: 'tpl-mortgage',
            name: 'Kredyt hipoteczny',
            categoryId: 'cat-housing',
            kind: 'FIXED_BILL',
            dueDate: '2026-02-28',
            paymentDestinationId: 'dest-bank',
            plannedAmountCents: 320_000,
            actualAmountCents: null,
            amountStatus: 'CONFIRMED',
            payerMode: 'PINNED_MEMBER',
            assignedMemberId: 'member-1',
            paymentStatus: 'PENDING',
            paidAt: null,
            paymentNote: '',
            deltaAdjustmentExpenseId: null,
        });
        expect(drafts[1].payerMode).toBe('JOINT_ACCOUNT');
        expect(drafts[1].assignedMemberId).toBeNull();
        expect(drafts[2].payerMode).toBe('JOINT_ACCOUNT');
        expect(drafts[2].assignedMemberId).toBeNull();
    });

    it('skips templates that already have an obligation in the target month', () => {
        const drafts = generateMonthObligations(
            [FIXED_TEMPLATE, POOL_TEMPLATE],
            '2026-02',
            [{ templateId: 'tpl-mortgage' }, { templateId: null }],
            [],
        );

        expect(drafts.map((draft) => draft.templateId)).toEqual(['tpl-food']);
    });

    it('uses confirmed history when generating ESTIMATE_THEN_ACTUAL variable bills', () => {
        const variableTemplate: PlannableObligationTemplate = {
            ...FIXED_TEMPLATE,
            id: 'tpl-elec',
            kind: 'VARIABLE_BILL',
            defaultAmountCents: 25_000,
            payerAssignmentMode: 'AUTO_OPTIMAL',
            pinnedMemberId: null,
            variableStrategy: 'ESTIMATE_THEN_ACTUAL',
        };
        const history: ConfirmedHistoryEntry[] = [
            {
                templateId: 'tpl-elec',
                yearMonth: '2026-01',
                plannedAmountCents: 20_000,
                actualAmountCents: 40_000,
                amountStatus: 'CONFIRMED',
            },
        ];

        const drafts = generateMonthObligations([variableTemplate], '2026-02', [], history);

        expect(drafts[0].plannedAmountCents).toBe(40_000);
        expect(drafts[0].amountStatus).toBe('ESTIMATED');
        expect(drafts[0].payerMode).toBe('AUTO_OPTIMAL');
        expect(drafts[0].assignedMemberId).toBeNull();
    });
});
