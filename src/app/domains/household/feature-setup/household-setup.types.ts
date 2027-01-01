import { Category } from '@finances-app/shared/data/category.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
} from '@finances-app/shared/data/payment-destination.model';

export interface DestinationDialogData {
    readonly destination: PaymentDestination | null;
    readonly initialKind: PaymentDestinationKind;
}

export interface CategoryDialogData {
    readonly category: Category | null;
}

export type DeleteTarget =
    { kind: 'destination'; entity: PaymentDestination } | { kind: 'category'; entity: Category };
