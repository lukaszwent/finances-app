import {
    BillingCycle,
    ObligationKind,
    PayerAssignmentMode,
    VariableStrategy,
} from '../util-obligations/obligation-planning.types';

export interface ObligationFormModel {
    name: string;
    categoryId: string;
    kind: ObligationKind;
    amountPln: string;
    dueDayOfMonth: string;
    paymentDestinationId: string;
    payerAssignmentMode: PayerAssignmentMode;
    pinnedMemberId: string;
    billingCycle: BillingCycle;
    variableStrategy: VariableStrategy;
}
