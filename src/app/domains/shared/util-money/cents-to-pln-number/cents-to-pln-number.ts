import { MoneyCents } from '../money.types';

const CENTS_PER_PLN: number = 100;

export function centsToPlnNumber(cents: MoneyCents): number {
    return cents / CENTS_PER_PLN;
}
