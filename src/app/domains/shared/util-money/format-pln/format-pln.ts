import { centsToPlnNumber } from '../cents-to-pln-number/cents-to-pln-number';
import { MoneyCents } from '../money.types';

const PLN_FORMATTER: Intl.NumberFormat = new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
});

export function formatPln(cents: MoneyCents): string {
    return PLN_FORMATTER.format(centsToPlnNumber(cents));
}
