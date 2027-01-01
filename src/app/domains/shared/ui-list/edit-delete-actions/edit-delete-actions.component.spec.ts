import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { EditDeleteActionsComponent } from './edit-delete-actions.component';

describe('EditDeleteActionsComponent', () => {
    it('emits edit and delete and respects the disabled state', async () => {
        const fixture = TestBed.createComponent(EditDeleteActionsComponent);
        const emitted: string[] = [];

        fixture.componentRef.setInput('editTestId', 'edit');
        fixture.componentRef.setInput('deleteTestId', 'delete');
        fixture.componentRef.setInput('editAriaLabel', 'Edytuj');
        fixture.componentRef.setInput('deleteAriaLabel', 'Usuń');
        fixture.componentInstance.edit.subscribe(() => emitted.push('edit'));
        fixture.componentInstance.delete.subscribe(() => emitted.push('delete'));
        await fixture.whenStable();

        const el = fixture.nativeElement as HTMLElement;
        const editButton = el.querySelector<HTMLButtonElement>('button[data-testid="edit"]')!;
        const deleteButton = el.querySelector<HTMLButtonElement>('button[data-testid="delete"]')!;

        editButton.click();
        deleteButton.click();

        expect(emitted).toEqual(['edit', 'delete']);

        fixture.componentRef.setInput('deleteDisabled', true);
        await fixture.whenStable();

        expect(deleteButton.disabled).toBe(true);
    });
});
