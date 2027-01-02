import { ComponentFixture, TestBed } from '@angular/core/testing';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it, vi } from 'vitest';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { IncomeItemRowComponent } from './income-item-row.component';

describe('IncomeItemRowComponent', () => {
    const income: MonthlyIncome = {
        id: 'inc-1',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        yearMonth: '2026-11',
        memberId: 'm1',
        title: 'Pensja',
        amountCents: 900_000,
        expectedDayOfMonth: 10,
        isRecurringDefault: true,
        receivedAt: null,
    };

    function setup(item: MonthlyIncome = income) {
        TestBed.configureTestingModule({ imports: [IncomeItemRowComponent] });

        const fixture: ComponentFixture<IncomeItemRowComponent> =
            TestBed.createComponent(IncomeItemRowComponent);

        fixture.componentRef.setInput('income', item);
        fixture.detectChanges();

        return { fixture, root: fixture.nativeElement as HTMLElement };
    }

    it('renders recurring badge, pending status, and emits actions', () => {
        const { fixture, root } = setup();
        const toggleSpy = vi.fn();
        const editSpy = vi.fn();
        const deleteSpy = vi.fn();

        fixture.componentInstance.toggleReceived.subscribe(toggleSpy);
        fixture.componentInstance.edit.subscribe(editSpy);
        fixture.componentInstance.delete.subscribe(deleteSpy);

        expect(root.textContent).toContain('Stały');
        expect(root.textContent).toContain('Oczekuje');

        queryRequired<HTMLButtonElement>(root, '[data-testid="toggle-received-inc-1"]').click();
        queryRequired<HTMLButtonElement>(root, '[data-testid="edit-income-inc-1"]').click();
        queryRequired<HTMLButtonElement>(root, '[data-testid="delete-income-inc-1"]').click();

        expect(toggleSpy).toHaveBeenCalledWith(income);
        expect(editSpy).toHaveBeenCalledWith(income);
        expect(deleteSpy).toHaveBeenCalledWith(income);
    });

    it('shows received state when receivedAt is set', () => {
        const { root } = setup({ ...income, receivedAt: '2026-11-10', isRecurringDefault: false });

        expect(root.textContent).toContain('Otrzymano');
        expect(root.textContent).not.toContain('Stały');
    });
});
