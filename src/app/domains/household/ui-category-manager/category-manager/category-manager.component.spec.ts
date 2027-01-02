import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Category } from '@finances-app/shared/data/category.model';
import { createCategory } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { CategoryManagerComponent } from './category-manager.component';

const SYSTEM_CATEGORY = createCategory({
    id: 'c-sys',
    name: 'Kredyt hipoteczny',
    icon: 'home',
    isSystem: true,
});
const CUSTOM_CATEGORY = createCategory({
    id: 'c-custom',
    createdAt: 2_000,
    updatedAt: 2_000,
    name: 'Zwierzęta',
    icon: 'pets',
    isSystem: false,
});
const CATEGORIES_FIXTURE: readonly Category[] = [SYSTEM_CATEGORY, CUSTOM_CATEGORY];

describe('CategoryManagerComponent', () => {
    async function setup(categories: readonly Category[] = CATEGORIES_FIXTURE) {
        const fixture: ComponentFixture<CategoryManagerComponent> =
            TestBed.createComponent(CategoryManagerComponent);

        fixture.componentRef.setInput('categories', categories);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders empty-state message when no categories exist', async () => {
        const fixture = await setup([]);
        const el = fixture.nativeElement as HTMLElement;

        expect(el.textContent).toContain('Brak kategorii.');
    });

    it('marks system categories with a badge and disables delete only on system categories', async () => {
        const fixture = await setup();
        const el = fixture.nativeElement as HTMLElement;
        const deleteSystem = queryRequired<HTMLButtonElement>(
            el,
            'button[data-testid="delete-category-c-sys"]',
        );
        const deleteCustom = queryRequired<HTMLButtonElement>(
            el,
            'button[data-testid="delete-category-c-custom"]',
        );

        expect(el.textContent).toContain('Kredyt hipoteczny');
        expect(el.textContent).toContain('Systemowa');
        expect(el.textContent).toContain('Zwierzęta');
        expect(deleteSystem.disabled).toBe(true);
        expect(deleteCustom.disabled).toBe(false);
    });

    it('emits addRequested when the new category button is clicked', async () => {
        const fixture = await setup();
        let addCount = 0;

        fixture.componentInstance.addRequested.subscribe(() => {
            addCount += 1;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="add-category"]',
        ).click();

        expect(addCount).toBe(1);
    });

    it('emits editRequested for a system category when its edit button is clicked', async () => {
        const fixture = await setup();
        let edited: Nullable<Category> = null;

        fixture.componentInstance.editRequested.subscribe((category) => {
            edited = category;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="edit-category-c-sys"]',
        ).click();

        expect(edited).toEqual(SYSTEM_CATEGORY);
    });

    it('emits deleteRequested for a custom category when its delete button is clicked', async () => {
        const fixture = await setup();
        let deleted: Nullable<Category> = null;

        fixture.componentInstance.deleteRequested.subscribe((category) => {
            deleted = category;
        });

        queryRequired<HTMLButtonElement>(
            fixture.nativeElement as HTMLElement,
            'button[data-testid="delete-category-c-custom"]',
        ).click();

        expect(deleted).toEqual(CUSTOM_CATEGORY);
    });
});
