import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';

export interface DestinationSection {
    kind: PaymentDestinationKind;
    title: string;
    icon: string;
    emptyText: string;
    items: readonly PaymentDestination[];
    showOwnerMeta: boolean;
    canDelete: boolean;
    deleteBlockedHint: string | null;
}
