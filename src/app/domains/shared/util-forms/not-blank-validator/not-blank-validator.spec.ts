import { describe, expect, it } from 'vitest';
import { notBlank } from './not-blank-validator';

describe('notBlank', () => {
    it('returns a blank validation error for empty and whitespace-only values', () => {
        const validator = notBlank('Pole jest wymagane.');

        expect(validator({ value: () => '' })).toEqual({
            kind: 'blank',
            message: 'Pole jest wymagane.',
        });
        expect(validator({ value: () => '   \t\n  ' })).toEqual({
            kind: 'blank',
            message: 'Pole jest wymagane.',
        });
    });

    it('returns null when the trimmed value is non-empty', () => {
        const validator = notBlank('Pole jest wymagane.');

        expect(validator({ value: () => 'Jan' })).toBeNull();
        expect(validator({ value: () => '  a  ' })).toBeNull();
    });
});
