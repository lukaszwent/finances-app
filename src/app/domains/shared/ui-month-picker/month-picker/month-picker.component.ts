import { Component, computed, input, output } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { formatYearMonthLabel } from '../../util-date/format-year-month-label/format-year-month-label';
import { YearMonth } from '../../util-date/year-month.types';

@Component({
    selector: 'app-month-picker',
    imports: [MatButton, MatIconButton, MatIcon],
    templateUrl: './month-picker.component.html',
    styleUrl: './month-picker.component.scss',
})
export class MonthPickerComponent {
    public readonly yearMonth = input.required<YearMonth>();
    public readonly isCurrentMonth = input.required<boolean>();

    public readonly previous = output<void>();
    public readonly next = output<void>();
    public readonly resetToday = output<void>();

    protected readonly label = computed(() => formatYearMonthLabel(this.yearMonth()));
}
