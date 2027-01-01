import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { Category } from '@finances-app/shared/data/category.model';
import { EditDeleteActionsComponent } from '@finances-app/shared/ui-list/edit-delete-actions/edit-delete-actions.component';

@Component({
    selector: 'app-category-manager',
    imports: [EditDeleteActionsComponent, MatButton, MatIcon],
    templateUrl: './category-manager.component.html',
    styleUrl: './category-manager.component.scss',
})
export class CategoryManagerComponent {
    public readonly categories = input.required<readonly Category[]>();

    public readonly addRequested = output<void>();
    public readonly editRequested = output<Category>();
    public readonly deleteRequested = output<Category>();
}
