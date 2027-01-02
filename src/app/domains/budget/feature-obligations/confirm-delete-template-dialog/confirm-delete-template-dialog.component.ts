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
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { ObligationsStore } from '../../data/obligations/obligations.store';
import { ConfirmDeleteTemplateDialogData } from '../obligations-feature.types';

@Component({
    selector: 'app-confirm-delete-template-dialog',
    imports: [MatButton, MatDialogActions, MatDialogContent, MatDialogTitle],
    templateUrl: './confirm-delete-template-dialog.component.html',
})
export class ConfirmDeleteTemplateDialogComponent {
    private readonly obligationsStore = inject(ObligationsStore);
    private readonly dialogRef = inject(MatDialogRef<ConfirmDeleteTemplateDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<ConfirmDeleteTemplateDialogData>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onConfirmDelete(): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () => this.obligationsStore.deleteTemplate(this.data.template.id),
            successMessage: 'Usunięto szablon zobowiązania.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
