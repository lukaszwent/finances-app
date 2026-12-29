import { MoneyCents } from '../money.types';

const CENTS_PER_PLN: number = 100;

export function plnToCents(plnValue: number | string): MoneyCents {
    if (typeof plnValue === 'number') {
        if (!Number.isFinite(plnValue)) {
            throw new Error(`Invalid PLN value: ${plnValue}`);
        }

        const cents: MoneyCents = Math.round(plnValue * CENTS_PER_PLN);

        return cents === 0 ? 0 : cents;
    }

    const normalized: string = plnValue.replace(/[\s\u00A0\u202F]/g, '').replace(',', '.');

    if (normalized.length === 0) {
        throw new Error('PLN value cannot be empty');
    }

    const parsed: number = Number(normalized);

    if (!Number.isFinite(parsed)) {
        throw new Error(`Invalid PLN value: "${plnValue}"`);
    }

    const cents: MoneyCents = Math.round(parsed * CENTS_PER_PLN);

    return cents === 0 ? 0 : cents;
}
