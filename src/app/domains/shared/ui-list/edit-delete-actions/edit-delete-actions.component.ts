import { Component, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';

@Component({
    selector: 'app-edit-delete-actions',
    imports: [MatIcon, MatIconButton],
    templateUrl: './edit-delete-actions.component.html',
    styleUrl: './edit-delete-actions.component.scss',
})
export class EditDeleteActionsComponent {
    public readonly editTestId = input.required<string>();
    public readonly deleteTestId = input.required<string>();
    public readonly editAriaLabel = input.required<string>();
    public readonly deleteAriaLabel = input.required<string>();
    public readonly deleteDisabled = input(false);

    public readonly edit = output<void>();
    public readonly delete = output<void>();
}
