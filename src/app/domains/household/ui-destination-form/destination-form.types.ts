import { PaymentDestinationKind } from '@finances-app/shared/data/payment-destination.model';

export interface DestinationFormModel {
    kind: PaymentDestinationKind;
    name: string;
    ownerMemberId: string;
    accountNumberOrHint: string;
}
