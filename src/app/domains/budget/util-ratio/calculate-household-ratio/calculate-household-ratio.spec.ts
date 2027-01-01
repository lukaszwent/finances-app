import { describe, expect, it } from 'vitest';
import { calculateHouseholdRatio } from './calculate-household-ratio';

describe('calculateHouseholdRatio', () => {
    it('returns exact proportional weights and basis points for 9 000 zł and 6 000 zł', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            member1IncomeCents: 900_000,
            member2IncomeCents: 600_000,
            customShareBpsMember1: null,
        });

        expect(result.weights[0]).toBeCloseTo(0.6, 10);
        expect(result.weights[1]).toBeCloseTo(0.4, 10);
        expect(result.shareBps).toEqual([6_000, 4_000]);
        expect(result.totalIncomeCents).toBe(1_500_000);
        expect(result.isFallbackEqual).toBe(false);
    });

    it('returns equal 50/50 shares for equal incomes', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            member1IncomeCents: 500_000,
            member2IncomeCents: 500_000,
            customShareBpsMember1: null,
        });

        expect(result).toEqual({
            weights: [0.5, 0.5],
            shareBps: [5_000, 5_000],
            totalIncomeCents: 1_000_000,
            isFallbackEqual: false,
        });
    });

    it('rounds repeating ratios with allocateByWeights so basis points always sum to 10000', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            member1IncomeCents: 200_000,
            member2IncomeCents: 100_000,
            customShareBpsMember1: null,
        });

        expect(result.shareBps).toEqual([6_667, 3_333]);
        expect(result.shareBps[0] + result.shareBps[1]).toBe(10_000);
        expect(result.weights[0]).toBeCloseTo(2 / 3, 10);
        expect(result.weights[1]).toBeCloseTo(1 / 3, 10);
        expect(result.isFallbackEqual).toBe(false);
    });

    it('handles single-earner household with 100% / 0%', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            member1IncomeCents: 0,
            member2IncomeCents: 800_000,
            customShareBpsMember1: null,
        });

        expect(result).toEqual({
            weights: [0, 1],
            shareBps: [0, 10_000],
            totalIncomeCents: 800_000,
            isFallbackEqual: false,
        });
    });

    it('falls back to 50/50 with isFallbackEqual=true when total income is 0', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            member1IncomeCents: 0,
            member2IncomeCents: 0,
            customShareBpsMember1: null,
        });

        expect(result).toEqual({
            weights: [0.5, 0.5],
            shareBps: [5_000, 5_000],
            totalIncomeCents: 0,
            isFallbackEqual: true,
        });
    });

    it('uses clamped custom share in CUSTOM mode without fallback flag', () => {
        expect(
            calculateHouseholdRatio({
                mode: 'CUSTOM',
                member1IncomeCents: 900_000,
                member2IncomeCents: 600_000,
                customShareBpsMember1: 5_500,
            }),
        ).toEqual({
            weights: [0.55, 0.45],
            shareBps: [5_500, 4_500],
            totalIncomeCents: 1_500_000,
            isFallbackEqual: false,
        });

        expect(
            calculateHouseholdRatio({
                mode: 'CUSTOM',
                member1IncomeCents: 0,
                member2IncomeCents: 0,
                customShareBpsMember1: 12_345,
            }),
        ).toEqual({
            weights: [1, 0],
            shareBps: [10_000, 0],
            totalIncomeCents: 0,
            isFallbackEqual: false,
        });

        expect(
            calculateHouseholdRatio({
                mode: 'CUSTOM',
                member1IncomeCents: 0,
                member2IncomeCents: 0,
                customShareBpsMember1: -250,
            }),
        ).toEqual({
            weights: [0, 1],
            shareBps: [0, 10_000],
            totalIncomeCents: 0,
            isFallbackEqual: false,
        });
    });

    it('defaults custom share to 5000 bps when customShareBpsMember1 is null', () => {
        const result = calculateHouseholdRatio({
            mode: 'CUSTOM',
            member1IncomeCents: 900_000,
            member2IncomeCents: 100_000,
            customShareBpsMember1: null,
        });

        expect(result).toEqual({
            weights: [0.5, 0.5],
            shareBps: [5_000, 5_000],
            totalIncomeCents: 1_000_000,
            isFallbackEqual: false,
        });
    });
});
