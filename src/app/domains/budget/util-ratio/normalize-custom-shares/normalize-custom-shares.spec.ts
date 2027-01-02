import { describe, expect, it } from 'vitest';
import {
    normalizeCustomShareBasisPoints,
    rebalanceCustomShareForMember,
} from './normalize-custom-shares';

describe('normalizeCustomShareBasisPoints', () => {
    it('returns an empty map for zero members', () => {
        expect(normalizeCustomShareBasisPoints([], { a: 5_000 })).toEqual({});
    });

    it('falls back to equal split summing to 10000 when custom shares are missing or all zero', () => {
        expect(normalizeCustomShareBasisPoints(['a', 'b'], null)).toEqual({ a: 5_000, b: 5_000 });
        expect(normalizeCustomShareBasisPoints(['a', 'b', 'c'], { a: 0, b: 0, c: 0 })).toEqual({
            a: 3_334,
            b: 3_333,
            c: 3_333,
        });
    });

    it('normalizes arbitrary positive weights to exactly 10000 basis points', () => {
        expect(normalizeCustomShareBasisPoints(['a', 'b'], { a: 3, b: 1 })).toEqual({
            a: 7_500,
            b: 2_500,
        });
        expect(
            normalizeCustomShareBasisPoints(['a', 'b', 'c'], { a: 5_000, b: 3_000, c: 2_000 }),
        ).toEqual({
            a: 5_000,
            b: 3_000,
            c: 2_000,
        });
    });
});

describe('rebalanceCustomShareForMember', () => {
    it('updates a 2-member household directly so total stays 10000', () => {
        expect(
            rebalanceCustomShareForMember(['a', 'b'], { a: 6_000, b: 4_000 }, 'a', 5_500),
        ).toEqual({
            a: 5_500,
            b: 4_500,
        });
    });

    it('rebalances remaining members proportionally for a 3-member household', () => {
        const result = rebalanceCustomShareForMember(
            ['a', 'b', 'c'],
            { a: 4_000, b: 3_000, c: 3_000 },
            'a',
            6_000,
        );

        expect(result).toEqual({ a: 6_000, b: 2_000, c: 2_000 });
    });

    it('clamps out-of-range basis points between 0 and 10000', () => {
        expect(
            rebalanceCustomShareForMember(['a', 'b'], { a: 5_000, b: 5_000 }, 'a', 12_000),
        ).toEqual({
            a: 10_000,
            b: 0,
        });
        expect(
            rebalanceCustomShareForMember(['a', 'b'], { a: 5_000, b: 5_000 }, 'a', -500),
        ).toEqual({
            a: 0,
            b: 10_000,
        });
    });
});
