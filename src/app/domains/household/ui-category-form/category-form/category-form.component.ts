import { Component, effect, input, output, signal } from '@angular/core';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import {
    Category,
    CATEGORY_ICON_OPTIONS,
    CategoryIconOption,
    SaveCategoryInput,
} from '@finances-app/shared/data/category.model';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

const MAX_CATEGORY_NAME_LENGTH = 40;

@Component({
    selector: 'app-category-form',
    imports: [FormActionsComponent, MatButton, MatIcon, TextFieldComponent],
    templateUrl: './category-form.component.html',
    styleUrl: './category-form.component.scss',
})
export class CategoryFormComponent {
    public readonly category = input<Nullable<Category>>(null);
    public readonly iconOptions = input<readonly CategoryIconOption[]>(CATEGORY_ICON_OPTIONS);
    public readonly existingNames = input<readonly string[]>([]);
    public readonly saving = input(false);

    public readonly submitted = output<SaveCategoryInput>();
    public readonly cancelled = output<void>();

    protected readonly model = signal({
        name: '',
        icon: CATEGORY_ICON_OPTIONS[0].name,
    });
    protected readonly categoryForm = this.createCategoryForm();

    constructor() {
        effect(() => this.syncModelFromInput());
    }

    protected selectIcon(icon: string): void {
        this.model.update((current) => ({ ...current, icon }));
    }

    protected onSubmit(): void {
        if (this.categoryForm().invalid() || this.saving()) {
            return;
        }

        const current = this.model();

        this.submitted.emit({
            id: this.category()?.id,
            name: current.name.trim(),
            icon: current.icon,
        });
    }

    private createCategoryForm() {
        return form(this.model, (path) => {
            required(path.name, { message: 'Nazwa kategorii jest wymagana.' });
            validate(path.name, ({ value }) => this.validateCategoryName(value()));
            maxLength(path.name, MAX_CATEGORY_NAME_LENGTH, { message: 'Maksymalnie 40 znaków.' });
        });
    }

    private validateCategoryName(value: string) {
        const trimmed = value.trim();

        if (!trimmed) {
            return { kind: 'blank', message: 'Nazwa kategorii jest wymagana.' };
        }

        const currentName = this.category()?.name.trim().toLocaleLowerCase('pl-PL') ?? null;
        const candidate = trimmed.toLocaleLowerCase('pl-PL');
        const duplicate = this.existingNames().some((existing) => {
            const normalized = existing.trim().toLocaleLowerCase('pl-PL');

            return normalized === candidate && normalized !== currentName;
        });

        if (duplicate) {
            return { kind: 'duplicate', message: 'Kategoria o tej nazwie już istnieje.' };
        }

        return null;
    }

    private syncModelFromInput(): void {
        const existing = this.category();

        if (existing) {
            this.model.set({
                name: existing.name,
                icon: existing.icon,
            });
        } else {
            this.model.set({
                name: '',
                icon: this.iconOptions()[0]?.name ?? 'category',
            });
        }
    }
}
