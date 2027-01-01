import { Component, effect, input, output, signal } from '@angular/core';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { centsToPlnNumber } from '@finances-app/shared/util-money/cents-to-pln-number/cents-to-pln-number';
import { plnToCents } from '@finances-app/shared/util-money/pln-to-cents/pln-to-cents';
import { MonthlyIncome, SaveMonthlyIncomeInput } from '../../data/monthly-income.model';
import { IncomeFormModel } from '../income-form.types';

const MAX_TITLE_LENGTH = 60;
const MIN_DAY = 1;
const MAX_DAY = 31;
const DEFAULT_PAYDAY = '10';
const DAY_PATTERN = /^\d+$/;

@Component({
    selector: 'app-income-form',
    imports: [FormActionsComponent, MatButton, MatCheckbox, TextFieldComponent],
    templateUrl: './income-form.component.html',
    styleUrl: './income-form.component.scss',
})
export class IncomeFormComponent {
    public readonly income = input<MonthlyIncome | null>(null);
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
    protected readonly incomeForm = this.createIncomeForm();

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

    private createIncomeForm() {
        return form(this.model, (path) => {
            required(path.title, { message: 'Nazwa jest wymagana.' });
            validate(path.title, notBlank('Nazwa jest wymagana.'));
            maxLength(path.title, MAX_TITLE_LENGTH, { message: 'Maksymalnie 60 znaków.' });

            required(path.amountPln, { message: 'Kwota jest wymagana.' });
            validate(path.amountPln, ({ value }) => this.validateAmountPln(value()));

            required(path.expectedDayOfMonth, { message: 'Dzień wypłaty jest wymagany.' });
            validate(path.expectedDayOfMonth, ({ value }) => this.validatePayday(value()));
        });
    }

    private validateAmountPln(raw: string): { kind: string; message: string } | null {
        if (raw.length === 0) {
            return null;
        }

        if (raw.trim().length === 0) {
            return { kind: 'requiredAmount', message: 'Kwota jest wymagana.' };
        }

        try {
            const cents = plnToCents(raw);

            if (!Number.isInteger(cents) || cents < 0) {
                return { kind: 'invalidAmount', message: 'Kwota nie może być ujemna.' };
            }

            return null;
        } catch {
            return {
                kind: 'invalidAmount',
                message: 'Podaj poprawną kwotę (np. 9000 lub 9000,50).',
            };
        }
    }

    private validatePayday(raw: string): { kind: string; message: string } | null {
        if (raw.length === 0) {
            return null;
        }

        const trimmed = raw.trim();

        if (!DAY_PATTERN.test(trimmed)) {
            return { kind: 'invalidDay', message: 'Podaj liczbę całkowitą od 1 do 31.' };
        }

        const day = Number(trimmed);

        if (day < MIN_DAY || day > MAX_DAY) {
            return { kind: 'invalidDay', message: 'Dzień musi mieścić się w zakresie 1–31.' };
        }

        return null;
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
