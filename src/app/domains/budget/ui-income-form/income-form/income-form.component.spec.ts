import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    flushComponentUi,
    queryRequired,
    setInputValue,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it, vi } from 'vitest';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { IncomeFormComponent } from './income-form.component';

describe('IncomeFormComponent', () => {
    function setup(income: Nullable<MonthlyIncome> = null) {
        TestBed.configureTestingModule({
            imports: [IncomeFormComponent],
        });

        const fixture: ComponentFixture<IncomeFormComponent> =
            TestBed.createComponent(IncomeFormComponent);

        fixture.componentRef.setInput('income', income);
        fixture.componentRef.setInput('memberId', 'member-1');
        fixture.componentRef.setInput('yearMonth', '2026-11');
        fixture.detectChanges();

        return {
            fixture,
            root: fixture.nativeElement as HTMLElement,
        };
    }

    it('submits parsed cents and payday for a valid new income', async () => {
        const { fixture, root } = setup();
        const submittedSpy = vi.fn();

        fixture.componentInstance.submitted.subscribe(submittedSpy);

        setInputValue(
            queryRequired<HTMLInputElement>(root, '[data-testid="income-title"]'),
            'Pensja',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, '[data-testid="income-amount"]'),
            '9 000,50',
        );
        setInputValue(queryRequired<HTMLInputElement>(root, '[data-testid="income-day"]'), '10');
        await flushComponentUi(fixture);

        queryRequired<HTMLButtonElement>(root, '[data-testid="income-submit"]').click();
        expect(submittedSpy).toHaveBeenCalledWith({
            id: undefined,
            yearMonth: '2026-11',
            memberId: 'member-1',
            title: 'Pensja',
            amountCents: 900_050,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });
    });

    it('keeps submit disabled for invalid amount or payday', async () => {
        const { fixture, root } = setup();

        setInputValue(
            queryRequired<HTMLInputElement>(root, '[data-testid="income-title"]'),
            'Premia',
        );
        setInputValue(
            queryRequired<HTMLInputElement>(root, '[data-testid="income-amount"]'),
            '-100',
        );
        setInputValue(queryRequired<HTMLInputElement>(root, '[data-testid="income-day"]'), '32');
        await flushComponentUi(fixture);

        expect(
            queryRequired<HTMLButtonElement>(root, '[data-testid="income-submit"]').disabled,
        ).toBe(true);
    });

    it('prefills existing income values when editing', async () => {
        const existing: MonthlyIncome = {
            id: 'inc-9',
            createdAt: 1,
            updatedAt: 1,
            deletedAt: null,
            yearMonth: '2026-11',
            memberId: 'member-1',
            title: 'Premia',
            amountCents: 150_025,
            expectedDayOfMonth: 25,
            isRecurringDefault: false,
            receivedAt: null,
        };
        const { fixture, root } = setup(existing);

        await flushComponentUi(fixture);

        expect(queryRequired<HTMLInputElement>(root, '[data-testid="income-title"]').value).toBe(
            'Premia',
        );
        expect(queryRequired<HTMLInputElement>(root, '[data-testid="income-amount"]').value).toBe(
            '1500,25',
        );
        expect(queryRequired<HTMLInputElement>(root, '[data-testid="income-day"]').value).toBe(
            '25',
        );
    });
});
