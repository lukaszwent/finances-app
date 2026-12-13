import { describe, expect, it } from 'vitest';
import { formatPln } from './format-pln';

describe('formatPln', () => {
    const normalizeSpaces = (value: string): string => value.replace(/[\u00A0\u202F]/g, ' ');

    it('formats positive, zero, small, and negative cent amounts in pl-PL PLN', () => {
        expect(normalizeSpaces(formatPln(0))).toBe('0,00 zł');
        expect(normalizeSpaces(formatPln(1))).toBe('0,01 zł');
        expect(normalizeSpaces(formatPln(12345))).toBe('123,45 zł');
        expect(normalizeSpaces(formatPln(350000))).toBe('3500,00 zł');
        expect(normalizeSpaces(formatPln(-4250))).toBe('-42,50 zł');
    });
});
