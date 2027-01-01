import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import {
    AmountStatus,
    ObligationKind,
    PayerAssignmentMode,
    PaymentStatus,
} from '../util-obligations/obligation-planning.types';

export type RateUpdateScope = 'CURRENT_MONTH_ONLY' | 'CURRENT_AND_FUTURE_TEMPLATE';

export type ObligationsState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success' }
    | { status: 'error'; message: string };

export interface MonthlyObligation extends BaseEntity {
    yearMonth: YearMonth;
    templateId: string | null;
    name: string;
    categoryId: string;
    kind: ObligationKind;
    dueDate: string;
    paymentDestinationId: string;
    plannedAmountCents: MoneyCents;
    actualAmountCents: MoneyCents | null;
    amountStatus: AmountStatus;
    payerMode: PayerAssignmentMode;
    assignedMemberId: string | null;
    paymentStatus: PaymentStatus;
    paidAt: number | null;
    paymentNote: string;
    deltaAdjustmentExpenseId: string | null;
}

export interface UpdateObligationAmountInput {
    obligationId: string;
    amountCents: MoneyCents;
    scope: RateUpdateScope;
    amountStatus?: AmountStatus;
}
