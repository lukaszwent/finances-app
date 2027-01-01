import { describe, expect, it } from 'vitest';
import { formatPolishList, formatSharePercent } from './allocation-format-helpers';

describe('formatSharePercent', () => {
    it.each([
        { bps: 0, expected: '0%' },
        { bps: 6000, expected: '60%' },
        { bps: 4000, expected: '40%' },
        { bps: 6137, expected: '61,37%' },
        { bps: 5050, expected: '50,5%' },
        { bps: 10000, expected: '100%' },
    ])('formats $bps bps as "$expected"', ({ bps, expected }) => {
        expect(formatSharePercent(bps)).toBe(expected);
    });
});

describe('formatPolishList', () => {
    it.each([
        { items: [], expected: '' },
        { items: ['Kredyt'], expected: 'Kredyt' },
        { items: ['Kredyt', 'Ubezpieczenie'], expected: 'Kredyt i Ubezpieczenie' },
        {
            items: ['Ubezpieczenie', 'Czynsz', 'Prąd'],
            expected: 'Ubezpieczenie, Czynsz i Prąd',
        },
    ])('joins $items as "$expected"', ({ items, expected }) => {
        expect(formatPolishList(items)).toBe(expected);
    });
});
