import { describe, expect, it } from 'vitest';
import { nonNegativePlnAmount } from './pln-amount-validator';

describe('nonNegativePlnAmount', () => {
    const validator = nonNegativePlnAmount();

    it('accepts empty strings (handled by required()) and valid non-negative amounts', () => {
        expect(validator({ value: () => '' })).toBeNull();
        expect(validator({ value: () => '0' })).toBeNull();
        expect(validator({ value: () => '9000,50' })).toBeNull();
        expect(validator({ value: () => '1 200.25' })).toBeNull();
    });

    it('rejects whitespace-only, negative, and malformed amounts', () => {
        expect(validator({ value: () => '   ' })?.kind).toBe('requiredAmount');
        expect(validator({ value: () => '-10' })?.kind).toBe('invalidAmount');
        expect(validator({ value: () => 'abc' })?.kind).toBe('invalidAmount');
    });
});
