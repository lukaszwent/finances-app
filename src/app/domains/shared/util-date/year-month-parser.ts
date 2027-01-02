import { Optional } from '../util-types/nullability.types';
import { MonthNumber, YearMonth } from './year-month.types';

const MONTH_NUMBERS: readonly MonthNumber[] = [
    '01',
    '02',
    '03',
    '04',
    '05',
    '06',
    '07',
    '08',
    '09',
    '10',
    '11',
    '12',
];

export function toYearMonth(year: number, monthIndexZeroBased: number): YearMonth {
    const month: Optional<MonthNumber> = MONTH_NUMBERS[monthIndexZeroBased];

    if (!month) {
        throw new Error(`Invalid month index: ${monthIndexZeroBased}`);
    }

    return `${year}-${month}`;
}

export function parseYearMonth(ym: YearMonth): { year: number; monthIndex: number } {
    const [yearPart, monthPart] = ym.split('-');
    const year = Number(yearPart);
    const monthIndex: number = Number(monthPart) - 1;

    if (
        !Number.isInteger(year) ||
        !Number.isInteger(monthIndex) ||
        monthIndex < 0 ||
        monthIndex > 11
    ) {
        throw new Error(`Invalid YearMonth: "${ym}"`);
    }

    return { year, monthIndex };
}
