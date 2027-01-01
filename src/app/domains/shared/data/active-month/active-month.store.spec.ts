import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ActiveMonthStore, CURRENT_DATE_PROVIDER } from './active-month.store';

describe('ActiveMonthStore', () => {
    function setup(now: Date = new Date(2026, 11, 17)): ActiveMonthStore {
        TestBed.configureTestingModule({
            providers: [{ provide: CURRENT_DATE_PROVIDER, useValue: () => now }],
        });

        return TestBed.inject(ActiveMonthStore);
    }

    it('defaults to the current month with isCurrentMonth true', () => {
        const store: ActiveMonthStore = setup(new Date(2026, 11, 17));

        expect(store.activeMonth()).toBe('2026-12');
        expect(store.isCurrentMonth()).toBe(true);
    });

    it('moves to the previous month across a year boundary and marks isCurrentMonth false', () => {
        const store: ActiveMonthStore = setup(new Date(2026, 0, 15));

        store.previousMonth();

        expect(store.activeMonth()).toBe('2025-12');
        expect(store.isCurrentMonth()).toBe(false);
    });

    it('moves to the next month across a year boundary', () => {
        const store: ActiveMonthStore = setup(new Date(2026, 11, 17));

        store.nextMonth();

        expect(store.activeMonth()).toBe('2027-01');
        expect(store.isCurrentMonth()).toBe(false);
    });

    it('sets an explicit month and updates isCurrentMonth when returning to today', () => {
        const store: ActiveMonthStore = setup(new Date(2026, 11, 17));

        store.setMonth('2024-03');
        expect(store.activeMonth()).toBe('2024-03');
        expect(store.isCurrentMonth()).toBe(false);

        store.setMonth('2026-12');
        expect(store.isCurrentMonth()).toBe(true);
    });

    it('resets back to the current month', () => {
        const store: ActiveMonthStore = setup(new Date(2026, 11, 17));

        store.setMonth('2025-05');
        store.resetToCurrentMonth();

        expect(store.activeMonth()).toBe('2026-12');
        expect(store.isCurrentMonth()).toBe(true);
    });
});
