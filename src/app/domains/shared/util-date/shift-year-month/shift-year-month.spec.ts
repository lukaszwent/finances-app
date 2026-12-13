import { describe, expect, it } from 'vitest';
import { shiftYearMonth } from './shift-year-month';

describe('shiftYearMonth', () => {
    it('shifts months across year boundaries forwards and backwards', () => {
        expect(shiftYearMonth('2026-12', 1)).toBe('2027-01');
        expect(shiftYearMonth('2026-01', -1)).toBe('2025-12');
        expect(shiftYearMonth('2026-06', 0)).toBe('2026-06');
        expect(shiftYearMonth('2026-03', 14)).toBe('2027-05');
        expect(shiftYearMonth('2026-03', -14)).toBe('2025-01');
    });
});
