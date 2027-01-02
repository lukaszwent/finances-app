import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export type RatioMode = 'BY_INCOME' | 'CUSTOM';

/**
 * Custom contribution share per member expressed in basis points (10000 = 100.00%).
 * Keys are `Member.id` values. Normalized shares across active members always sum to 10000.
 */
export type CustomShareBasisPointsMap = Readonly<Record<string, number>>;

export interface MemberIncomeShareInput {
    memberId: string;
    incomeCents: MoneyCents;
}

export interface MemberRatioShare {
    memberId: string;
    incomeCents: MoneyCents;
    weight: number;
    shareBasisPoints: number;
}

export interface HouseholdRatioInput {
    mode: RatioMode;
    members: readonly MemberIncomeShareInput[];
    customShareBasisPointsByMemberId: Nullable<CustomShareBasisPointsMap>;
}

export interface HouseholdRatioResult {
    shares: readonly MemberRatioShare[];
    totalIncomeCents: MoneyCents;
    isFallbackEqual: boolean;
}
