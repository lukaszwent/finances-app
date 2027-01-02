import { Nullable } from '../util-types/nullability.types';
import { BaseEntity } from './base-entity.model';

export type PaymentDestinationKind = 'PERSONAL_ACCOUNT' | 'JOINT_ACCOUNT' | 'EXTERNAL_PAYEE';

export interface PaymentDestination extends BaseEntity {
    name: string;
    kind: PaymentDestinationKind;
    ownerMemberId: Nullable<string>;
    accountNumberOrHint: string;
}

export interface SavePaymentDestinationInput {
    id?: string;
    name: string;
    kind: PaymentDestinationKind;
    ownerMemberId: Nullable<string>;
    accountNumberOrHint: string;
}
