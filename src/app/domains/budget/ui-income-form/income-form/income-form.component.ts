import { Component, effect, input, output, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { centsToPlnNumber } from '@finances-app/shared/util-money/cents-to-pln-number/cents-to-pln-number';
import { plnToCents } from '@finances-app/shared/util-money/pln-to-cents/pln-to-cents';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { MonthlyIncome, SaveMonthlyIncomeInput } from '../../data/monthly-income.model';
import { applyIncomeFormValidation } from '../income-form-validators/income-form-validators';
import { IncomeFormModel } from '../income-form.types';

const DEFAULT_PAYDAY = '10';

@Component({
    selector: 'app-income-form',
    imports: [FormActionsComponent, MatButton, MatCheckbox, TextFieldComponent],
    templateUrl: './income-form.component.html',
    styleUrl: './income-form.component.scss',
})
export class IncomeFormComponent {
    public readonly income = input<Nullable<MonthlyIncome>>(null);
    public readonly memberId = input.required<string>();
    public readonly yearMonth = input.required<YearMonth>();
    public readonly saving = input(false);

    public readonly submitted = output<SaveMonthlyIncomeInput>();
    public readonly cancelled = output<void>();

    protected readonly model = signal<IncomeFormModel>({
        title: '',
        amountPln: '',
        expectedDayOfMonth: DEFAULT_PAYDAY,
        isRecurringDefault: true,
    });
    protected readonly incomeForm = form(this.model, (path) => applyIncomeFormValidation(path));

    constructor() {
        effect(() => this.syncModelFromInput());
    }

    protected onRecurringChange(checked: boolean): void {
        this.model.update((current) => ({ ...current, isRecurringDefault: checked }));
    }

    protected onSubmit(): void {
        if (this.incomeForm().invalid() || this.saving()) {
            return;
        }

        const current = this.model();
        const existing = this.income();

        this.submitted.emit({
            id: existing?.id,
            yearMonth: this.yearMonth(),
            memberId: this.memberId(),
            title: current.title.trim(),
            amountCents: plnToCents(current.amountPln),
            expectedDayOfMonth: Number(current.expectedDayOfMonth.trim()),
            isRecurringDefault: current.isRecurringDefault,
        });
    }

    private syncModelFromInput(): void {
        const existing = this.income();

        if (existing) {
            this.model.set({
                title: existing.title,
                amountPln: centsToPlnNumber(existing.amountCents).toFixed(2).replace('.', ','),
                expectedDayOfMonth: String(existing.expectedDayOfMonth),
                isRecurringDefault: existing.isRecurringDefault,
            });
        } else {
            this.model.set({
                title: '',
                amountPln: '',
                expectedDayOfMonth: DEFAULT_PAYDAY,
                isRecurringDefault: true,
            });
        }
    }
}
