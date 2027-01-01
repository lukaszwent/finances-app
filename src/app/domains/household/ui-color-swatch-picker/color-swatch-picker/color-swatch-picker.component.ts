import { Component, input, output } from '@angular/core';
import { MatIcon } from '@angular/material/icon';
import { MEMBER_COLOR_PALETTE, MemberColorOption } from '@finances-app/shared/data/member.model';

@Component({
    selector: 'app-color-swatch-picker',
    imports: [MatIcon],
    templateUrl: './color-swatch-picker.component.html',
    styleUrl: './color-swatch-picker.component.scss',
})
export class ColorSwatchPickerComponent {
    public readonly palette = input<readonly MemberColorOption[]>(MEMBER_COLOR_PALETTE);
    public readonly selectedHex = input.required<string>();
    public readonly groupLabel = input.required<string>();

    public readonly colorSelected = output<string>();
}
