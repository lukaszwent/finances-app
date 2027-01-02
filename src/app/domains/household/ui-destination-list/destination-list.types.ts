import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export interface DestinationSection {
    kind: PaymentDestinationKind;
    title: string;
    icon: string;
    emptyText: string;
    items: readonly PaymentDestination[];
    showOwnerMeta: boolean;
    canDelete: boolean;
    deleteBlockedHint: Nullable<string>;
}
