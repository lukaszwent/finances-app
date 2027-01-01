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

    public readonly activeMonth = this._activeMonth.asReadonly();
    public readonly isCurrentMonth = computed(
        () => this._activeMonth() === getCurrentYearMonth(this.getNow()),
    );

    public previousMonth(): void {
        this._activeMonth.update((current) => shiftYearMonth(current, -1));
    }

    public nextMonth(): void {
        this._activeMonth.update((current) => shiftYearMonth(current, 1));
    }

    public setMonth(yearMonth: YearMonth): void {
        this._activeMonth.set(yearMonth);
    }

    public resetToCurrentMonth(): void {
        this._activeMonth.set(getCurrentYearMonth(this.getNow()));
    }
}
