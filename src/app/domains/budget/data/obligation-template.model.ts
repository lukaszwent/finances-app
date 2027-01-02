import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import {
    BillingCycle,
    ObligationKind,
    PayerAssignmentMode,
    VariableStrategy,
} from '../util-obligations/obligation-planning.types';

export interface ObligationTemplate extends BaseEntity {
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

export interface SaveObligationTemplateInput {
    id?: string;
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
