import { Component, inject, signal } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { SavePaymentDestinationInput } from '@finances-app/shared/data/payment-destination.model';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { DestinationFormComponent } from '../../ui-destination-form/destination-form/destination-form.component';
import { DestinationDialogData } from '../household-setup.types';

@Component({
    selector: 'app-destination-dialog',
    imports: [DestinationFormComponent, MatDialogContent, MatDialogTitle],
    templateUrl: './destination-dialog.component.html',
})
export class DestinationDialogComponent {
    private readonly store = inject(HouseholdDirectoryStore);
    private readonly dialogRef = inject(MatDialogRef<DestinationDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<DestinationDialogData>(MAT_DIALOG_DATA);
    protected readonly members = this.store.members;
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onSubmit(input: SavePaymentDestinationInput): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () => this.store.savePaymentDestination(input),
            successMessage: input.id
                ? 'Zaktualizowano konto lub odbiorcę.'
                : 'Dodano konto lub odbiorcę.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
