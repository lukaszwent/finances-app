import { allocateByWeights } from '@finances-app/shared/util-money/allocate-by-weights/allocate-by-weights';
import { HouseholdRatioInput, HouseholdRatioResult } from '../ratio.types';

const TOTAL_BPS = 10_000;
const HALF_BPS = 5_000;
const EQUAL_WEIGHT = 0.5;

export function calculateHouseholdRatio(input: HouseholdRatioInput): HouseholdRatioResult {
    const income1 = Math.max(0, Math.round(input.member1IncomeCents));
    const income2 = Math.max(0, Math.round(input.member2IncomeCents));
    const totalIncomeCents = income1 + income2;

    if (input.mode === 'CUSTOM') {
        const rawBps = input.customShareBpsMember1 ?? HALF_BPS;
        const member1Bps = clampBps(rawBps);
        const member2Bps = TOTAL_BPS - member1Bps;

        return {
            weights: [member1Bps / TOTAL_BPS, member2Bps / TOTAL_BPS],
            shareBps: [member1Bps, member2Bps],
            totalIncomeCents,
            isFallbackEqual: false,
        };
    }

    if (totalIncomeCents === 0) {
        return {
            weights: [EQUAL_WEIGHT, EQUAL_WEIGHT],
            shareBps: [HALF_BPS, HALF_BPS],
            totalIncomeCents: 0,
            isFallbackEqual: true,
        };
    }

    const weights: readonly [number, number] = [
        income1 / totalIncomeCents,
        income2 / totalIncomeCents,
    ];
    const [bps1, bps2] = allocateByWeights(TOTAL_BPS, [income1, income2]);

    return {
        weights,
        shareBps: [bps1, bps2],
        totalIncomeCents,
        isFallbackEqual: false,
    };
}

function clampBps(value: number): number {
    if (!Number.isFinite(value)) {
        return HALF_BPS;
    }

    return Math.min(TOTAL_BPS, Math.max(0, Math.round(value)));
}
