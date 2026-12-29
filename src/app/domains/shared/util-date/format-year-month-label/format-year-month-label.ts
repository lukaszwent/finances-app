import { parseYearMonth } from '../year-month-parser';
import { YearMonth } from '../year-month.types';

const DEFAULT_LOCALE: string = 'pl-PL';

export function formatYearMonthLabel(ym: YearMonth, locale: string = DEFAULT_LOCALE): string {
    const { year, monthIndex } = parseYearMonth(ym);
    const date: Date = new Date(Date.UTC(year, monthIndex, 1));
    const formatted: string = new Intl.DateTimeFormat(locale, {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(date);

    return formatted.length > 0
        ? formatted[0].toLocaleUpperCase(locale) + formatted.slice(1)
        : formatted;
}
