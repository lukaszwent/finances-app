import { parseYearMonth, toYearMonth } from '../year-month-parser';
import { YearMonth } from '../year-month.types';

const MONTHS_PER_YEAR: number = 12;

export function shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth {
    if (!Number.isInteger(deltaMonths)) {
        throw new Error(`deltaMonths must be an integer, received ${deltaMonths}`);
    }

    const { year, monthIndex } = parseYearMonth(ym);
    const totalMonths: number = year * MONTHS_PER_YEAR + monthIndex + deltaMonths;
    const nextYear: number = Math.floor(totalMonths / MONTHS_PER_YEAR);
    const nextMonthIndex: number =
        ((totalMonths % MONTHS_PER_YEAR) + MONTHS_PER_YEAR) % MONTHS_PER_YEAR;

    return toYearMonth(nextYear, nextMonthIndex);
}
