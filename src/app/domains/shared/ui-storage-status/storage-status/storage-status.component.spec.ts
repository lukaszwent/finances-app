import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { queryRequired } from '../../util-testing/dom-test-helpers/dom-test-helpers';
import { StorageStatusComponent } from './storage-status.component';

interface PassiveCase {
    label: string;
    state: StoragePersistenceState;
    expectedText: string;
}

interface RetryCase {
    label: string;
    state: StoragePersistenceState;
    expectedText: string;
}

describe('StorageStatusComponent', () => {
    async function setup(storageState: StoragePersistenceState) {
        const fixture: ComponentFixture<StorageStatusComponent> =
            TestBed.createComponent(StorageStatusComponent);

        fixture.componentRef.setInput('storageState', storageState);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it.each<PassiveCase>([
        { label: 'idle', state: { status: 'idle' }, expectedText: 'Sprawdzanie zapisu…' },
        { label: 'loading', state: { status: 'loading' }, expectedText: 'Sprawdzanie zapisu…' },
        {
            label: 'persisted',
            state: { status: 'success', persisted: true, supported: true },
            expectedText: 'Zapis trwały aktywny',
        },
        {
            label: 'unsupported',
            state: { status: 'success', persisted: false, supported: false },
            expectedText: 'Brak wsparcia',
        },
    ])(
        'renders passive text without retry button for $label state',
        async ({ state, expectedText }) => {
            const fixture = await setup(state);
            const el = fixture.nativeElement as HTMLElement;

            expect(el.textContent).toContain(expectedText);
            expect(el.querySelector('button')).toBeNull();
        },
    );

    it.each<RetryCase>([
        {
            label: 'temporary',
            state: { status: 'success', persisted: false, supported: true },
            expectedText: 'ponów',
        },
        {
            label: 'error',
            state: { status: 'error', message: 'Denied' },
            expectedText: 'Błąd zapisu',
        },
    ])('renders retry button and emits retry for $label state', async ({ state, expectedText }) => {
        const fixture = await setup(state);
        const el = fixture.nativeElement as HTMLElement;
        let retryCount = 0;

        fixture.componentInstance.retry.subscribe(() => {
            retryCount += 1;
        });

        const button = queryRequired<HTMLButtonElement>(el, 'button');

        expect(button.textContent).toContain(expectedText);
        button.click();

        expect(retryCount).toBe(1);
    });
});
