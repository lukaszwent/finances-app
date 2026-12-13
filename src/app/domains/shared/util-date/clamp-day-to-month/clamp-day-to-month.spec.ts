import { describe, expect, it } from 'vitest';
import { clampDayToMonth } from './clamp-day-to-month';

describe('clampDayToMonth', () => {
    it('clamps days to the last day of standard, 30-day, and leap-year February months', () => {
        expect(clampDayToMonth('2026-02', 31)).toBe('2026-02-28');
        expect(clampDayToMonth('2024-02', 31)).toBe('2024-02-29');
        expect(clampDayToMonth('2024-02', 29)).toBe('2024-02-29');
        expect(clampDayToMonth('2026-04', 31)).toBe('2026-04-30');
        expect(clampDayToMonth('2026-12', 5)).toBe('2026-12-05');
        expect(clampDayToMonth('2026-12', 0)).toBe('2026-12-01');
    });
});
