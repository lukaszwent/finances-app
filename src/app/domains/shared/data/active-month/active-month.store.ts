import { computed, inject, InjectionToken, Service, signal } from '@angular/core';
import { getCurrentYearMonth } from '../../util-date/get-current-year-month/get-current-year-month';
import { shiftYearMonth } from '../../util-date/shift-year-month/shift-year-month';
import { YearMonth } from '../../util-date/year-month.types';

export const CURRENT_DATE_PROVIDER = new InjectionToken<() => Date>('CURRENT_DATE_PROVIDER', {
    providedIn: 'root',
    factory: () => () => new Date(),
});

@Service()
export class ActiveMonthStore {
    private readonly getNow = inject(CURRENT_DATE_PROVIDER);
    private readonly _activeMonth = signal<YearMonth>(getCurrentYearMonth(this.getNow()));

    readonly activeMonth = this._activeMonth.asReadonly();
    readonly isCurrentMonth = computed(
        () => this._activeMonth() === getCurrentYearMonth(this.getNow()),
    );

    previousMonth(): void {
        this._activeMonth.update((current) => shiftYearMonth(current, -1));
    }

    nextMonth(): void {
        this._activeMonth.update((current) => shiftYearMonth(current, 1));
    }

    setMonth(yearMonth: YearMonth): void {
        this._activeMonth.set(yearMonth);
    }

    resetToCurrentMonth(): void {
        this._activeMonth.set(getCurrentYearMonth(this.getNow()));
    }
}
