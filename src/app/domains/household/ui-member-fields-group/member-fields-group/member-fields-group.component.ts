import { Component, input, output } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { MEMBER_COLOR_PALETTE, MemberColorOption } from '@finances-app/shared/data/member.model';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { ColorSwatchPickerComponent } from '../../ui-color-swatch-picker/color-swatch-picker/color-swatch-picker.component';

@Component({
    selector: 'app-member-fields-group',
    imports: [ColorSwatchPickerComponent, TextFieldComponent],
    templateUrl: './member-fields-group.component.html',
    styleUrl: './member-fields-group.component.scss',
})
export class MemberFieldsGroupComponent {
    public readonly title = input.required<string>();
    public readonly nameField = input.required<FieldTree<string>>();
    public readonly nameLabel = input.required<string>();
    public readonly nameTestId = input.required<string>();
    public readonly autocomplete = input<Nullable<string>>(null);
    public readonly colorPalette = input<readonly MemberColorOption[]>(MEMBER_COLOR_PALETTE);
    public readonly selectedColorHex = input.required<string>();
    public readonly colorGroupLabel = input.required<string>();
    public readonly colorTestId = input.required<string>();

    public readonly colorSelected = output<string>();
}
