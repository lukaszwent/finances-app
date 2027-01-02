import { Category } from '@finances-app/shared/data/category.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export interface DestinationDialogData {
    readonly destination: Nullable<PaymentDestination>;
    readonly initialKind: PaymentDestinationKind;
}

export interface CategoryDialogData {
    readonly category: Nullable<Category>;
}

export type DeleteTarget =
    { kind: 'destination'; entity: PaymentDestination } | { kind: 'category'; entity: Category };
