import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form } from '@angular/forms/signals';
import { describe, expect, it } from 'vitest';
import { AccountFieldsGroupComponent } from './account-fields-group.component';

describe('AccountFieldsGroupComponent', () => {
    it('renders both fields and emits nameEdited only for the name field', async () => {
        const model = signal({ name: 'Konto', hint: '...1234' });
        const accountForm = TestBed.runInInjectionContext(() => form(model));
        const fixture = TestBed.createComponent(AccountFieldsGroupComponent);
        let editedCount = 0;

        fixture.componentRef.setInput('nameField', accountForm.name);
        fixture.componentRef.setInput('hintField', accountForm.hint);
        fixture.componentRef.setInput('nameLabel', 'Nazwa konta');
        fixture.componentRef.setInput('nameTestId', 'name');
        fixture.componentRef.setInput('hintTestId', 'hint');
        fixture.componentInstance.nameEdited.subscribe(() => {
            editedCount += 1;
        });
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;
        const name = el.querySelector<HTMLInputElement>('input[data-testid="name"]')!;
        const hint = el.querySelector<HTMLInputElement>('input[data-testid="hint"]')!;

        expect(name.value).toBe('Konto');
        expect(hint.value).toBe('...1234');

        hint.dispatchEvent(new Event('input'));
        name.dispatchEvent(new Event('input'));

        expect(editedCount).toBe(1);
    });
});
