import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { SelectOption } from '../select-field.types';

@Component({
    selector: 'app-select-field',
    imports: [FormField, MatError, MatFormField, MatLabel, MatOption, MatSelect],
    templateUrl: './select-field.component.html',
    styleUrl: './select-field.component.scss',
})
export class SelectFieldComponent {
    public readonly field = input.required<FieldTree<string>>();
    public readonly options = input.required<readonly SelectOption[]>();
    public readonly label = input.required<string>();
    public readonly testId = input.required<string>();

    protected readonly state = computed(() => this.field()());
}
