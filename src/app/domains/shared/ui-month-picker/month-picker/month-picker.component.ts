import {
    Component,
    computed,
    input,
    InputSignal,
    output,
    OutputEmitterRef,
    Signal,
} from '@angular/core';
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
    public readonly yearMonth: InputSignal<YearMonth> = input.required<YearMonth>();
    public readonly isCurrentMonth: InputSignal<boolean> = input.required<boolean>();

    public readonly previous: OutputEmitterRef<void> = output<void>();
    public readonly next: OutputEmitterRef<void> = output<void>();
    public readonly resetToday: OutputEmitterRef<void> = output<void>();

    protected readonly label: Signal<string> = computed((): string =>
        formatYearMonthLabel(this.yearMonth()),
    );
}
