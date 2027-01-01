import { clampDayToMonth } from '@finances-app/shared/util-date/clamp-day-to-month/clamp-day-to-month';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { estimateVariableBill } from '../estimate-variable-bill/estimate-variable-bill';
import {
    ConfirmedHistoryEntry,
    ExistingMonthObligationRef,
    GeneratedMonthlyObligationDraft,
    PayerAssignmentMode,
    PlannableObligationTemplate,
} from '../obligation-planning.types';

export function generateMonthObligations(
    templates: readonly PlannableObligationTemplate[],
    targetMonth: YearMonth,
    existingMonthObligations: readonly ExistingMonthObligationRef[],
    confirmedHistory: readonly ConfirmedHistoryEntry[],
): GeneratedMonthlyObligationDraft[] {
    const existingTemplateIds = new Set(
        existingMonthObligations
            .map((item) => item.templateId)
            .filter((templateId): templateId is string => templateId !== null),
    );

    return templates
        .filter(
            (template) =>
                template.isActive &&
                template.activeFromMonth <= targetMonth &&
                !existingTemplateIds.has(template.id),
        )
        .map((template) => buildDraft(template, targetMonth, confirmedHistory));
}

function buildDraft(
    template: PlannableObligationTemplate,
    targetMonth: YearMonth,
    confirmedHistory: readonly ConfirmedHistoryEntry[],
): GeneratedMonthlyObligationDraft {
    const estimate = estimateVariableBill(template, targetMonth, confirmedHistory);
    const payerMode = resolvePayerMode(template);

    return {
        yearMonth: targetMonth,
        templateId: template.id,
        name: template.name,
        categoryId: template.categoryId,
        kind: template.kind,
        dueDate: clampDayToMonth(targetMonth, template.dueDayOfMonth),
        paymentDestinationId: template.paymentDestinationId,
        plannedAmountCents: estimate.plannedAmountCents,
        actualAmountCents: null,
        amountStatus: estimate.amountStatus,
        payerMode,
        assignedMemberId: payerMode === 'PINNED_MEMBER' ? template.pinnedMemberId : null,
        paymentStatus: 'PENDING',
        paidAt: null,
        paymentNote: '',
        deltaAdjustmentExpenseId: null,
    };
}

function resolvePayerMode(template: PlannableObligationTemplate): PayerAssignmentMode {
    if (template.kind === 'JOINT_POOL' || template.variableStrategy === 'MONTHLY_RESERVE') {
        return 'JOINT_ACCOUNT';
    }

    return template.payerAssignmentMode;
}
