import { describe, expect, it } from 'vitest';
import { plnToCents } from './pln-to-cents';

describe('plnToCents', () => {
    it('converts numbers and Polish/English decimal strings to integer cents', () => {
        expect(plnToCents(0)).toBe(0);
        expect(plnToCents(0.01)).toBe(1);
        expect(plnToCents(123.45)).toBe(12345);
        expect(plnToCents('123,45')).toBe(12345);
        expect(plnToCents('123.45')).toBe(12345);
        expect(plnToCents('1 234,56')).toBe(123456);
        expect(plnToCents('-42,50')).toBe(-4250);
        expect(plnToCents(-0.01)).toBe(-1);
    });

    it('avoids IEEE-754 floating point drift for classic edge values', () => {
        expect(plnToCents(19.99)).toBe(1999);
        expect(plnToCents(0.1 + 0.2)).toBe(30);
    });

    it('throws for invalid or non-finite input', () => {
        expect(() => plnToCents('')).toThrow();
        expect(() => plnToCents('abc')).toThrow();
        expect(() => plnToCents(Number.NaN)).toThrow();
        expect(() => plnToCents(Number.POSITIVE_INFINITY)).toThrow();
    });
});
