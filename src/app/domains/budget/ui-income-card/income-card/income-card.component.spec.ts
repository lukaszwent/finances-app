import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createMember } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    normalizeWhitespace,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { describe, expect, it, vi } from 'vitest';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { IncomeCardComponent } from './income-card.component';

describe('IncomeCardComponent', () => {
    const member = createMember({ id: 'm1', name: 'Jan' });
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

    function setup(
        incomes: readonly MonthlyIncome[],
        totalCents: number,
        shareBasisPoints = 6_000,
    ) {
        TestBed.configureTestingModule({
            imports: [IncomeCardComponent],
        });

        const fixture: ComponentFixture<IncomeCardComponent> =
            TestBed.createComponent(IncomeCardComponent);

        fixture.componentRef.setInput('member', member);
        fixture.componentRef.setInput('incomes', incomes);
        fixture.componentRef.setInput('totalCents', totalCents);
        fixture.componentRef.setInput('shareBasisPoints', shareBasisPoints);
        fixture.componentRef.setInput('testIdPrefix', 'member1');
        fixture.detectChanges();

        return {
            fixture,
            root: fixture.nativeElement as HTMLElement,
        };
    }

    it('renders empty state and emits addIncome when clicked', () => {
        const { fixture, root } = setup([], 0, 5_000);
        const addSpy = vi.fn();

        fixture.componentInstance.addIncome.subscribe(addSpy);

        expect(root.textContent).toContain('Brak dodanych dochodów w tym miesiącu.');

        queryRequired<HTMLButtonElement>(root, '[data-testid="add-income-member1"]').click();
        expect(addSpy).toHaveBeenCalledTimes(1);
    });

    it('displays income details, payday, total, and emits toggle/edit/delete events', () => {
        const { fixture, root } = setup([income], 900_000, 6_000);
        const toggleSpy = vi.fn();
        const editSpy = vi.fn();
        const deleteSpy = vi.fn();

        fixture.componentInstance.toggleReceived.subscribe(toggleSpy);
        fixture.componentInstance.editIncome.subscribe(editSpy);
        fixture.componentInstance.deleteIncome.subscribe(deleteSpy);

        expect(normalizeWhitespace(root.textContent ?? '')).toContain('Pensja');
        expect(normalizeWhitespace(root.textContent ?? '')).toContain('10. dzień miesiąca');
        expect(
            normalizeWhitespace(
                queryRequired<HTMLElement>(root, '[data-testid="income-total-member1"]')
                    .textContent ?? '',
            ),
        ).toContain('9000,00 zł');

        const toggleBtn = queryRequired<HTMLButtonElement>(
            root,
            '[data-testid="toggle-received-inc-1"]',
        );

        expect(toggleBtn.textContent).toContain('Oczekuje');
        toggleBtn.click();
        expect(toggleSpy).toHaveBeenCalledWith(income);

        queryRequired<HTMLButtonElement>(root, '[data-testid="edit-income-inc-1"]').click();
        queryRequired<HTMLButtonElement>(root, '[data-testid="delete-income-inc-1"]').click();

        expect(editSpy).toHaveBeenCalledWith(income);
        expect(deleteSpy).toHaveBeenCalledWith(income);
    });
});
