import { parseYearMonth } from '@finances-app/shared/util-date/year-month-parser';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import {
    ConfirmedHistoryEntry,
    PlannableObligationTemplate,
    VariableBillEstimateResult,
} from '../obligation-planning.types';

const RECENT_HISTORY_LIMIT = 3;
const MONTHS_PER_YEAR = 12;

export function estimateVariableBill(
    template: PlannableObligationTemplate,
    targetMonth: YearMonth,
    confirmedHistory: readonly ConfirmedHistoryEntry[],
): VariableBillEstimateResult {
    switch (template.variableStrategy) {
        case 'ESTIMATE_THEN_ACTUAL':
            return estimateFromHistory(template, targetMonth, confirmedHistory);
        case 'INVOICE_ONLY':
            return isInvoiceCycleActive(template, targetMonth)
                ? { plannedAmountCents: template.defaultAmountCents, amountStatus: 'ESTIMATED' }
                : { plannedAmountCents: 0, amountStatus: 'SKIPPED_CYCLE' };
        case 'MONTHLY_RESERVE':
        case 'NONE':
            return { plannedAmountCents: template.defaultAmountCents, amountStatus: 'CONFIRMED' };
    }
}

function estimateFromHistory(
    template: PlannableObligationTemplate,
    targetMonth: YearMonth,
    confirmedHistory: readonly ConfirmedHistoryEntry[],
): VariableBillEstimateResult {
    const recentConfirmed = confirmedHistory
        .filter(
            (entry) =>
                entry.templateId === template.id &&
                entry.amountStatus === 'CONFIRMED' &&
                entry.yearMonth < targetMonth,
        )
        .sort((a, b) => b.yearMonth.localeCompare(a.yearMonth))
        .slice(0, RECENT_HISTORY_LIMIT);

    if (recentConfirmed.length === 0) {
        return { plannedAmountCents: template.defaultAmountCents, amountStatus: 'ESTIMATED' };
    }

    const total = recentConfirmed.reduce(
        (sum, entry) => sum + (entry.actualAmountCents ?? entry.plannedAmountCents),
        0,
    );

    return {
        plannedAmountCents: Math.round(total / recentConfirmed.length),
        amountStatus: 'ESTIMATED',
    };
}

function isInvoiceCycleActive(
    template: PlannableObligationTemplate,
    targetMonth: YearMonth,
): boolean {
    if (template.billingCycle === 'MONTHLY') {
        return true;
    }

    if (template.billingCycle === 'IRREGULAR') {
        return false;
    }

    const start = parseYearMonth(template.activeFromMonth);
    const target = parseYearMonth(targetMonth);
    const monthDiff =
        (target.year - start.year) * MONTHS_PER_YEAR + (target.monthIndex - start.monthIndex);

    if (monthDiff < 0) {
        return false;
    }

    if (template.billingCycle === 'BIMONTHLY') {
        return monthDiff % 2 === 0;
    }

    return monthDiff % 3 === 0;
}
