import { describe, expect, it } from 'vitest';
import { formatBpsPercent } from './format-bps-percent';

describe('formatBpsPercent', () => {
    it('formats basis points as Polish percentage with two decimal places', () => {
        expect(formatBpsPercent(6_000)).toBe('60,00%');
        expect(formatBpsPercent(6_667)).toBe('66,67%');
        expect(formatBpsPercent(3_333)).toBe('33,33%');
        expect(formatBpsPercent(0)).toBe('0,00%');
        expect(formatBpsPercent(10_000)).toBe('100,00%');
    });
});
