import { Component, input, output } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

@Component({
    selector: 'app-account-fields-group',
    imports: [TextFieldComponent],
    templateUrl: './account-fields-group.component.html',
    styleUrl: './account-fields-group.component.scss',
})
export class AccountFieldsGroupComponent {
    public readonly nameField = input.required<FieldTree<string>>();
    public readonly hintField = input.required<FieldTree<string>>();
    public readonly nameLabel = input.required<string>();
    public readonly nameTestId = input.required<string>();
    public readonly hintTestId = input.required<string>();
    public readonly hint = input<Nullable<string>>(null);

    public readonly nameEdited = output<void>();
}
