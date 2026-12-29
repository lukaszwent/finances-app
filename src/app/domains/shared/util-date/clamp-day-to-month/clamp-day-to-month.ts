import { parseYearMonth } from '../year-month-parser';
import { YearMonth } from '../year-month.types';

const MIN_DAY_OF_MONTH: number = 1;
const DAY_PAD_LENGTH: number = 2;

export function clampDayToMonth(ym: YearMonth, dayOfMonth: number): string {
    const { year, monthIndex } = parseYearMonth(ym);
    const daysInMonth: number = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const clampedDay: number = Math.min(
        Math.max(Math.trunc(dayOfMonth), MIN_DAY_OF_MONTH),
        daysInMonth,
    );
    const dayStr: string = String(clampedDay).padStart(DAY_PAD_LENGTH, '0');

    return `${ym}-${dayStr}`;
}
