import { Component, computed, input, output } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Nullable } from '../../util-types/nullability.types';

@Component({
    selector: 'app-text-field',
    imports: [FormField, MatError, MatFormField, MatHint, MatInput, MatLabel],
    templateUrl: './text-field.component.html',
    styleUrl: './text-field.component.scss',
})
export class TextFieldComponent {
    public readonly field = input.required<FieldTree<string>>();
    public readonly label = input.required<string>();
    public readonly testId = input.required<string>();
    public readonly autocomplete = input<Nullable<string>>(null);
    public readonly hint = input<Nullable<string>>(null);

    public readonly edited = output<void>();

    protected readonly state = computed(() => this.field()());
}
