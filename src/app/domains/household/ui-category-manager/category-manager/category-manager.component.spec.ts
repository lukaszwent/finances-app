import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category } from '@finances-app/shared/data/category.model';
import { describe, expect, it } from 'vitest';
import { CategoryManagerComponent } from './category-manager.component';

const CATEGORIES_FIXTURE: readonly Category[] = [
    {
        id: 'c-sys',
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        name: 'Kredyt hipoteczny',
        icon: 'home',
        isSystem: true,
    },
    {
        id: 'c-custom',
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
        name: 'Zwierzęta',
        icon: 'pets',
        isSystem: false,
    },
];

describe('CategoryManagerComponent', () => {
    async function setup() {
        const fixture: ComponentFixture<CategoryManagerComponent> =
            TestBed.createComponent(CategoryManagerComponent);

        fixture.componentRef.setInput('categories', CATEGORIES_FIXTURE);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('shows system and custom categories, disables delete on system categories, and allows editing all categories', async () => {
        const fixture = await setup();
        const el = fixture.nativeElement as HTMLElement;
        let addCount = 0;
        let edited: Category | null = null;
        let deleted: Category | null = null;

        fixture.componentInstance.addRequested.subscribe(() => {
            addCount += 1;
        });
        fixture.componentInstance.editRequested.subscribe((category) => {
            edited = category;
        });
        fixture.componentInstance.deleteRequested.subscribe((category) => {
            deleted = category;
        });

        expect(el.textContent).toContain('Kredyt hipoteczny');
        expect(el.textContent).toContain('Systemowa');
        expect(el.textContent).toContain('Zwierzęta');

        const deleteSys = el.querySelector<HTMLButtonElement>(
            'button[data-testid="delete-category-c-sys"]',
        );
        const deleteCustom = el.querySelector<HTMLButtonElement>(
            'button[data-testid="delete-category-c-custom"]',
        );

        expect(deleteSys?.disabled).toBe(true);
        expect(deleteCustom?.disabled).toBe(false);

        el.querySelector<HTMLButtonElement>('button[data-testid="add-category"]')?.click();
        el.querySelector<HTMLButtonElement>('button[data-testid="edit-category-c-sys"]')?.click();
        deleteCustom?.click();

        expect(addCount).toBe(1);
        expect(edited).toEqual(CATEGORIES_FIXTURE[0]);
        expect(deleted).toEqual(CATEGORIES_FIXTURE[1]);
    });
});
