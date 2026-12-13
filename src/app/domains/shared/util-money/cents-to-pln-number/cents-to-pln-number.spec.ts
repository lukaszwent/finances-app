import { describe, expect, it } from 'vitest';
import { centsToPlnNumber } from './cents-to-pln-number';

describe('centsToPlnNumber', () => {
    it('converts integer cents to decimal PLN numbers', () => {
        expect(centsToPlnNumber(0)).toBe(0);
        expect(centsToPlnNumber(1)).toBe(0.01);
        expect(centsToPlnNumber(12345)).toBe(123.45);
        expect(centsToPlnNumber(-4250)).toBe(-42.5);
    });
});
