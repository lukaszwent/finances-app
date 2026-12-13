import { toYearMonth } from '../year-month-parser';
import { YearMonth } from '../year-month.types';

export function getCurrentYearMonth(now: Date = new Date()): YearMonth {
    return toYearMonth(now.getFullYear(), now.getMonth());
}
