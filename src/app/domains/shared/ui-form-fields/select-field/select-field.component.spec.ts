import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, required } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { SelectFieldComponent } from './select-field.component';

describe('SelectFieldComponent', () => {
    it('renders the label and shows the first error once touched', async () => {
        const model = signal({ owner: '' });
        const ownerForm = TestBed.runInInjectionContext(() =>
            form(model, (path) => {
                required(path.owner, { message: 'Wybierz właściciela.' });
            }),
        );
        const fixture = TestBed.createComponent(SelectFieldComponent);

        fixture.componentRef.setInput('field', ownerForm.owner);
        fixture.componentRef.setInput('label', 'Właściciel');
        fixture.componentRef.setInput('testId', 'owner');
        fixture.componentRef.setInput('options', [{ value: 'm1', label: 'Jan' }]);
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('mat-select[data-testid="owner"]')).not.toBeNull();
        expect(el.textContent).toContain('Właściciel');

        ownerForm.owner().markAsTouched();
        await fixture.whenStable();

        expect(el.querySelector('mat-error')?.textContent).toContain('Wybierz właściciela.');
    });
});
