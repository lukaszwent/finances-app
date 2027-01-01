import { describe, expect, it } from 'vitest';
import { parseDueDayOfMonth, parseNonNegativePlnCents } from './obligation-input-parsers';

describe('obligation-input-parsers', () => {
    it.each([
        { input: '1234,56', expected: 123_456 },
        { input: '1 200.50', expected: 120_050 },
        { input: '0', expected: 0 },
        { input: '', expected: null },
        { input: '-10', expected: null },
        { input: 'abc', expected: null },
    ])('parses PLN input "$input" as $expected', ({ input, expected }) => {
        expect(parseNonNegativePlnCents(input)).toBe(expected);
    });

    it.each([
        { input: '1', expected: 1 },
        { input: '15', expected: 15 },
        { input: '31', expected: 31 },
        { input: '0', expected: null },
        { input: '32', expected: null },
        { input: '12.5', expected: null },
        { input: '', expected: null },
    ])('parses due day input "$input" as $expected', ({ input, expected }) => {
        expect(parseDueDayOfMonth(input)).toBe(expected);
    });
});
