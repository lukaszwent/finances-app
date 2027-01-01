import { Category } from './category.model';
import { Member } from './member.model';
import { PaymentDestination } from './payment-destination.model';

export interface HouseholdDirectorySnapshot {
    members: Member[];
    paymentDestinations: PaymentDestination[];
    categories: Category[];
}

export type HouseholdDirectoryState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success' }
    | { status: 'error'; message: string };

export interface OnboardingMemberInput {
    name: string;
    colorHex: string;
    personalAccountName: string;
    personalAccountHint: string;
}

export interface OnboardingSetupInput {
    members: readonly OnboardingMemberInput[];
    jointAccountName: string;
    jointAccountHint: string;
}
