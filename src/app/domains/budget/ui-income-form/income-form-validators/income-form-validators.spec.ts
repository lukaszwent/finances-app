import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { IncomeFormModel } from '../income-form.types';
import { applyIncomeFormValidation } from './income-form-validators';

describe('applyIncomeFormValidation', () => {
    function createIncomeFormSignal(initial: IncomeFormModel) {
        return TestBed.runInInjectionContext(() => {
            const model = signal(initial);
            const incomeForm = form(model, (path) => applyIncomeFormValidation(path));

            return { model, incomeForm };
        });
    }

    it('accepts a valid income model', () => {
        const { incomeForm } = createIncomeFormSignal({
            title: 'Pensja',
            amountPln: '9000,50',
            expectedDayOfMonth: '10',
            isRecurringDefault: true,
        });

        expect(incomeForm().valid()).toBe(true);
    });

    it('rejects blank title, negative amount, and out-of-range payday', () => {
        const { incomeForm } = createIncomeFormSignal({
            title: '   ',
            amountPln: '-50',
            expectedDayOfMonth: '32',
            isRecurringDefault: true,
        });

        expect(incomeForm().invalid()).toBe(true);
    });
});
