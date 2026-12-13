import { describe, expect, it } from 'vitest';
import { getCurrentYearMonth } from './get-current-year-month';

describe('getCurrentYearMonth', () => {
    it('formats single-digit and double-digit months as YYYY-MM', () => {
        expect(getCurrentYearMonth(new Date(2026, 0, 15))).toBe('2026-01');
        expect(getCurrentYearMonth(new Date(2026, 11, 31))).toBe('2026-12');
    });
});
