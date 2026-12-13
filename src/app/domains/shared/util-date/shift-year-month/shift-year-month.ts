import { parseYearMonth, toYearMonth } from '../year-month-parser';
import { YearMonth } from '../year-month.types';

const MONTHS_PER_YEAR = 12;

export function shiftYearMonth(ym: YearMonth, deltaMonths: number): YearMonth {
    if (!Number.isInteger(deltaMonths)) {
        throw new Error(`deltaMonths must be an integer, received ${deltaMonths}`);
    }

    const { year, monthIndex } = parseYearMonth(ym);
    const totalMonths = year * MONTHS_PER_YEAR + monthIndex + deltaMonths;
    const nextYear = Math.floor(totalMonths / MONTHS_PER_YEAR);
    const nextMonthIndex = ((totalMonths % MONTHS_PER_YEAR) + MONTHS_PER_YEAR) % MONTHS_PER_YEAR;

    return toYearMonth(nextYear, nextMonthIndex);
}
