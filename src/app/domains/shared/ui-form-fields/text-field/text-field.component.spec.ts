import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, required } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { TextFieldComponent } from './text-field.component';

describe('TextFieldComponent', () => {
    it('writes to the field, emits edited and shows the first error once touched', async () => {
        const model = signal({ name: 'Ania' });
        const nameForm = TestBed.runInInjectionContext(() =>
            form(model, (path) => {
                required(path.name, { message: 'Pole wymagane.' });
            }),
        );
        const fixture = TestBed.createComponent(TextFieldComponent);
        let editedCount = 0;

        fixture.componentRef.setInput('field', nameForm.name);
        fixture.componentRef.setInput('label', 'Imię');
        fixture.componentRef.setInput('testId', 'name');
        fixture.componentInstance.edited.subscribe(() => {
            editedCount += 1;
        });
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;
        const input = el.querySelector<HTMLInputElement>('input[data-testid="name"]')!;

        expect(input.value).toBe('Ania');
        expect(el.querySelector('mat-error')).toBeNull();

        input.value = '';
        input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new Event('blur'));
        await fixture.whenStable();

        expect(model().name).toBe('');
        expect(editedCount).toBe(1);
        expect(el.querySelector('mat-error')?.textContent).toContain('Pole wymagane.');
    });
});
