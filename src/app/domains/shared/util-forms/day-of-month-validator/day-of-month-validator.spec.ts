import { describe, expect, it } from 'vitest';
import { dayOfMonthRange } from './day-of-month-validator';

describe('dayOfMonthRange', () => {
    const validator = dayOfMonthRange();

    it('accepts empty strings (handled by required()) and integers from 1 to 31', () => {
        expect(validator({ value: () => '' })).toBeNull();
        expect(validator({ value: () => '1' })).toBeNull();
        expect(validator({ value: () => '10' })).toBeNull();
        expect(validator({ value: () => '31' })).toBeNull();
    });

    it('rejects non-integers and out-of-range days', () => {
        expect(validator({ value: () => '0' })?.kind).toBe('invalidDay');
        expect(validator({ value: () => '32' })?.kind).toBe('invalidDay');
        expect(validator({ value: () => '12.5' })?.kind).toBe('invalidDay');
        expect(validator({ value: () => 'abc' })?.kind).toBe('invalidDay');
    });
});
