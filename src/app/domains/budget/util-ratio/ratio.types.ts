import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export type RatioMode = 'BY_INCOME' | 'CUSTOM';

export interface HouseholdRatioInput {
    mode: RatioMode;
    member1IncomeCents: MoneyCents;
    member2IncomeCents: MoneyCents;
    customShareBpsMember1: number | null;
}

export interface HouseholdRatioResult {
    weights: readonly [number, number];
    shareBps: readonly [number, number];
    totalIncomeCents: MoneyCents;
    isFallbackEqual: boolean;
}
