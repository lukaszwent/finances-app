import { Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogActions,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { DeleteTarget } from '../household-setup.types';

@Component({
    selector: 'app-confirm-delete-dialog',
    imports: [MatButton, MatDialogActions, MatDialogContent, MatDialogTitle],
    templateUrl: './confirm-delete-dialog.component.html',
})
export class ConfirmDeleteDialogComponent {
    private readonly store = inject(HouseholdDirectoryStore);
    private readonly dialogRef = inject(MatDialogRef<ConfirmDeleteDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly target = inject<DeleteTarget>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onConfirmDelete(): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () =>
                this.target.kind === 'destination'
                    ? this.store.deletePaymentDestination(this.target.entity.id)
                    : this.store.deleteCategory(this.target.entity.id),
            successMessage:
                this.target.kind === 'destination'
                    ? 'Usunięto konto lub odbiorcę.'
                    : 'Usunięto kategorię.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
