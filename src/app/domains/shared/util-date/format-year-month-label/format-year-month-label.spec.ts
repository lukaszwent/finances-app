import { describe, expect, it } from 'vitest';
import { formatYearMonthLabel } from './format-year-month-label';

describe('formatYearMonthLabel', () => {
    it('formats capitalized month and year in pl-PL by default and supports custom locales', () => {
        expect(formatYearMonthLabel('2026-12')).toBe('Grudzień 2026');
        expect(formatYearMonthLabel('2027-01')).toBe('Styczeń 2027');
        expect(formatYearMonthLabel('2026-12', 'en-US')).toBe('December 2026');
    });
});
