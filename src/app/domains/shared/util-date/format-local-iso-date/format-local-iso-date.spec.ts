import { describe, expect, it } from 'vitest';
import { formatLocalIsoDate } from './format-local-iso-date';

describe('formatLocalIsoDate', () => {
    it('formats a local date as YYYY-MM-DD with zero-padded month and day', () => {
        expect(formatLocalIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
        expect(formatLocalIsoDate(new Date(2026, 11, 24))).toBe('2026-12-24');
    });
});
