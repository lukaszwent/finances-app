import { describe, expect, it } from 'vitest';
import { allocateByWeights } from './allocate-by-weights';

describe('allocateByWeights', () => {
    it('returns [0, 0] for zero cents', () => {
        expect(allocateByWeights(0, [60, 40])).toEqual([0, 0]);
    });

    it('allocates odd cent amounts 50/50 deterministically to person 1 without losing a cent', () => {
        expect(allocateByWeights(1, [50, 50])).toEqual([1, 0]);
        expect(allocateByWeights(101, [50, 50])).toEqual([51, 50]);
    });

    it('allocates by largest remainder and gives exact 0.5 ties to the higher weight', () => {
        expect(allocateByWeights(100, [60, 40])).toEqual([60, 40]);
        expect(allocateByWeights(100, [1, 2])).toEqual([33, 67]);
        expect(allocateByWeights(1, [30, 70])).toEqual([0, 1]);
        expect(allocateByWeights(10, [25, 75])).toEqual([2, 8]);
    });

    it('falls back to 50/50 when both weights are zero', () => {
        expect(allocateByWeights(101, [0, 0])).toEqual([51, 50]);
    });

    it('preserves exact sum for negative adjustment amounts', () => {
        expect(allocateByWeights(-1, [50, 50])).toEqual([-1, 0]);
        expect(allocateByWeights(-101, [50, 50])).toEqual([-51, -50]);
        expect(allocateByWeights(-100, [1, 2])).toEqual([-33, -67]);
    });

    it('throws for negative weights or non-integer cents', () => {
        expect(() => allocateByWeights(100, [-1, 2])).toThrow();
        expect(() => allocateByWeights(10.5, [50, 50])).toThrow();
    });

    it('supports arbitrary member counts while preserving exact cent totals', () => {
        expect(allocateByWeights(100, [])).toEqual([]);
        expect(allocateByWeights(100, [1])).toEqual([100]);
        expect(allocateByWeights(100, [1, 1, 1])).toEqual([34, 33, 33]);
        expect(allocateByWeights(10_000, [1, 1, 1])).toEqual([3_334, 3_333, 3_333]);
        expect(allocateByWeights(101, [0, 0, 0])).toEqual([34, 34, 33]);
    });
});
