import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { YearMonth } from '../../util-date/year-month.types';
import { queryRequired } from '../../util-testing/dom-test-helpers/dom-test-helpers';
import { MonthPickerComponent } from './month-picker.component';

describe('MonthPickerComponent', () => {
    async function setup(yearMonth: YearMonth = '2026-12', isCurrentMonth = true) {
        const fixture: ComponentFixture<MonthPickerComponent> =
            TestBed.createComponent(MonthPickerComponent);

        fixture.componentRef.setInput('yearMonth', yearMonth);
        fixture.componentRef.setInput('isCurrentMonth', isCurrentMonth);
        await fixture.whenStable();

        return fixture;
    }

    it('renders the Polish month and year label', async () => {
        const fixture: ComponentFixture<MonthPickerComponent> = await setup('2026-12', true);
        const element: HTMLElement = fixture.nativeElement as HTMLElement;

        expect(element.textContent).toContain('Grudzień 2026');
    });

    it('emits previous and next when navigation buttons are clicked', async () => {
        const fixture: ComponentFixture<MonthPickerComponent> = await setup('2026-12', true);
        const element: HTMLElement = fixture.nativeElement as HTMLElement;
        let previousCount = 0;
        let nextCount = 0;

        fixture.componentInstance.previous.subscribe(() => {
            previousCount += 1;
        });
        fixture.componentInstance.next.subscribe(() => {
            nextCount += 1;
        });

        queryRequired<HTMLButtonElement>(element, 'button[aria-label="Poprzedni miesiąc"]').click();
        queryRequired<HTMLButtonElement>(element, 'button[aria-label="Następny miesiąc"]').click();

        expect(previousCount).toBe(1);
        expect(nextCount).toBe(1);
    });

    it('emits resetToday when Dziś button is clicked on a non-current month', async () => {
        const fixture: ComponentFixture<MonthPickerComponent> = await setup('2026-10', false);
        const element: HTMLElement = fixture.nativeElement as HTMLElement;
        let resetCount = 0;

        fixture.componentInstance.resetToday.subscribe(() => {
            resetCount += 1;
        });

        const todayButton = queryRequired<HTMLButtonElement>(
            element,
            'button[aria-label="Wróć do bieżącego miesiąca"]',
        );

        expect(todayButton.disabled).toBe(false);
        expect(todayButton.getAttribute('aria-hidden')).not.toBe('true');

        todayButton.click();

        expect(resetCount).toBe(1);
    });

    it('hides and disables the Dziś button when already on the current month', async () => {
        const fixture: ComponentFixture<MonthPickerComponent> = await setup('2026-12', true);
        const element: HTMLElement = fixture.nativeElement as HTMLElement;
        const todayButton = queryRequired<HTMLButtonElement>(
            element,
            'button[aria-label="Wróć do bieżącego miesiąca"]',
        );

        expect(todayButton.disabled).toBe(true);
        expect(todayButton.getAttribute('aria-hidden')).toBe('true');
    });
});
