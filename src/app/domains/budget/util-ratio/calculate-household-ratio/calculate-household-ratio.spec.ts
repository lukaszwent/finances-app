import { describe, expect, it } from 'vitest';
import { calculateHouseholdRatio } from './calculate-household-ratio';

describe('calculateHouseholdRatio', () => {
    it('returns an empty fallback result when no members exist', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            members: [],
            customShareBasisPointsByMemberId: null,
        });

        expect(result).toEqual({
            shares: [],
            totalIncomeCents: 0,
            isFallbackEqual: true,
        });
    });

    it('calculates exact 60/40 shares for 9000 PLN and 6000 PLN incomes', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            members: [
                { memberId: 'jan', incomeCents: 900_000 },
                { memberId: 'ania', incomeCents: 600_000 },
            ],
            customShareBasisPointsByMemberId: null,
        });

        expect(result.isFallbackEqual).toBe(false);
        expect(result.totalIncomeCents).toBe(1_500_000);
        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([6_000, 4_000]);
        expect(result.shares.map((share) => share.weight)).toEqual([0.6, 0.4]);
    });

    it('rounds repeating ratios with allocateByWeights so basis points always sum to 10000', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            members: [
                { memberId: 'jan', incomeCents: 200_000 },
                { memberId: 'ania', incomeCents: 100_000 },
            ],
            customShareBasisPointsByMemberId: null,
        });

        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([6_667, 3_333]);
    });

    it('supports three household members in BY_INCOME mode', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            members: [
                { memberId: 'a', incomeCents: 500_000 },
                { memberId: 'b', incomeCents: 300_000 },
                { memberId: 'c', incomeCents: 200_000 },
            ],
            customShareBasisPointsByMemberId: null,
        });

        expect(result.totalIncomeCents).toBe(1_000_000);
        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([5_000, 3_000, 2_000]);
    });

    it('returns equal fallback shares when total income is zero', () => {
        const result = calculateHouseholdRatio({
            mode: 'BY_INCOME',
            members: [
                { memberId: 'jan', incomeCents: 0 },
                { memberId: 'ania', incomeCents: 0 },
                { memberId: 'ola', incomeCents: 0 },
            ],
            customShareBasisPointsByMemberId: null,
        });

        expect(result.isFallbackEqual).toBe(true);
        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([3_334, 3_333, 3_333]);
    });

    it('applies normalized custom basis points in CUSTOM mode', () => {
        const result = calculateHouseholdRatio({
            mode: 'CUSTOM',
            members: [
                { memberId: 'jan', incomeCents: 900_000 },
                { memberId: 'ania', incomeCents: 600_000 },
            ],
            customShareBasisPointsByMemberId: { jan: 5_500, ania: 4_500 },
        });

        expect(result.isFallbackEqual).toBe(false);
        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([5_500, 4_500]);
        expect(result.shares.map((share) => share.weight)).toEqual([0.55, 0.45]);
    });

    it('falls back to equal split when CUSTOM mode has null shares', () => {
        const result = calculateHouseholdRatio({
            mode: 'CUSTOM',
            members: [
                { memberId: 'jan', incomeCents: 900_000 },
                { memberId: 'ania', incomeCents: 600_000 },
            ],
            customShareBasisPointsByMemberId: null,
        });

        expect(result.shares.map((share) => share.shareBasisPoints)).toEqual([5_000, 5_000]);
    });
});
