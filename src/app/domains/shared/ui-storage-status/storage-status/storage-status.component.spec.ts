import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { StorageStatusComponent } from './storage-status.component';

describe('StorageStatusComponent', () => {
    async function setup(storageState: StoragePersistenceState) {
        const fixture: ComponentFixture<StorageStatusComponent> =
            TestBed.createComponent(StorageStatusComponent);

        fixture.componentRef.setInput('storageState', storageState);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders passive status text for idle, loading, persisted, and unsupported states', async () => {
        const idle = await setup({ status: 'idle' });

        expect((idle.nativeElement as HTMLElement).textContent).toContain('Sprawdzanie zapisu…');
        expect((idle.nativeElement as HTMLElement).querySelector('button')).toBeNull();
        TestBed.resetTestingModule();

        const persisted = await setup({ status: 'success', persisted: true, supported: true });

        expect((persisted.nativeElement as HTMLElement).textContent).toContain(
            'Zapis trwały aktywny',
        );
        expect((persisted.nativeElement as HTMLElement).querySelector('button')).toBeNull();
        TestBed.resetTestingModule();

        const unsupported = await setup({ status: 'success', persisted: false, supported: false });

        expect((unsupported.nativeElement as HTMLElement).textContent).toContain('Brak wsparcia');
        expect((unsupported.nativeElement as HTMLElement).querySelector('button')).toBeNull();
    });

    it('renders a retry button for temporary and error states and emits retry', async () => {
        const temporary = await setup({ status: 'success', persisted: false, supported: true });
        let retryCount = 0;

        temporary.componentInstance.retry.subscribe(() => {
            retryCount += 1;
        });

        const tempButton = (
            temporary.nativeElement as HTMLElement
        ).querySelector<HTMLButtonElement>('button');

        expect(tempButton?.textContent).toContain('ponów');
        tempButton?.click();
        expect(retryCount).toBe(1);
        TestBed.resetTestingModule();

        const errored = await setup({ status: 'error', message: 'Denied' });

        errored.componentInstance.retry.subscribe(() => {
            retryCount += 1;
        });

        const errButton = (errored.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
            'button',
        );

        expect(errButton?.textContent).toContain('Błąd zapisu');
        errButton?.click();
        expect(retryCount).toBe(2);
    });
});
