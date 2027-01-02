import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export type ObligationKind = 'FIXED_BILL' | 'VARIABLE_BILL' | 'JOINT_POOL';
export type BillingCycle = 'MONTHLY' | 'BIMONTHLY' | 'QUARTERLY' | 'IRREGULAR';
export type VariableStrategy = 'NONE' | 'ESTIMATE_THEN_ACTUAL' | 'INVOICE_ONLY' | 'MONTHLY_RESERVE';
export type PayerAssignmentMode = 'AUTO_OPTIMAL' | 'PINNED_MEMBER' | 'JOINT_ACCOUNT';
export type AmountStatus = 'CONFIRMED' | 'ESTIMATED' | 'SKIPPED_CYCLE';
export type PaymentStatus = 'PENDING' | 'PAID';

export interface PlannableObligationTemplate {
    id: string;
    name: string;
    categoryId: string;
    kind: ObligationKind;
    defaultAmountCents: MoneyCents;
    dueDayOfMonth: number;
    paymentDestinationId: string;
    payerAssignmentMode: PayerAssignmentMode;
    pinnedMemberId: Nullable<string>;
    billingCycle: BillingCycle;
    variableStrategy: VariableStrategy;
    isActive: boolean;
    activeFromMonth: YearMonth;
}

export interface ConfirmedHistoryEntry {
    templateId: string;
    yearMonth: YearMonth;
    plannedAmountCents: MoneyCents;
    actualAmountCents: Nullable<MoneyCents>;
    amountStatus: AmountStatus;
}

export interface ExistingMonthObligationRef {
    templateId: Nullable<string>;
}

export interface VariableBillEstimateResult {
    plannedAmountCents: MoneyCents;
    amountStatus: AmountStatus;
}

export interface GeneratedMonthlyObligationDraft {
    yearMonth: YearMonth;
    templateId: string;
    name: string;
    categoryId: string;
    kind: ObligationKind;
    dueDate: string;
    paymentDestinationId: string;
    plannedAmountCents: MoneyCents;
    actualAmountCents: null;
    amountStatus: AmountStatus;
    payerMode: PayerAssignmentMode;
    assignedMemberId: Nullable<string>;
    paymentStatus: PaymentStatus;
    paidAt: null;
    paymentNote: string;
    deltaAdjustmentExpenseId: null;
}
