import { Component, computed, inject, signal } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { SaveCategoryInput } from '@finances-app/shared/data/category.model';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { CategoryFormComponent } from '../../ui-category-form/category-form/category-form.component';
import { CategoryDialogData } from '../household-setup.types';

@Component({
    selector: 'app-category-dialog',
    imports: [CategoryFormComponent, MatDialogContent, MatDialogTitle],
    templateUrl: './category-dialog.component.html',
})
export class CategoryDialogComponent {
    private readonly store = inject(HouseholdDirectoryStore);
    private readonly dialogRef = inject(MatDialogRef<CategoryDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<CategoryDialogData>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);
    protected readonly existingCategoryNames = computed(() =>
        this.store.categories().map((category) => category.name),
    );

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onSubmit(input: SaveCategoryInput): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () => this.store.saveCategory(input),
            successMessage: input.id ? 'Zaktualizowano kategorię.' : 'Dodano kategorię.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
