import { Component, inject, signal } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActiveMonthStore } from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { SaveObligationTemplateInput } from '../../data/obligation-template.model';
import { ObligationsStore } from '../../data/obligations/obligations.store';
import { ObligationFormComponent } from '../../ui-obligation-form/obligation-form/obligation-form.component';
import { ObligationFormDialogData } from '../obligations-feature.types';

@Component({
    selector: 'app-obligation-form-dialog',
    imports: [MatDialogContent, MatDialogTitle, ObligationFormComponent],
    templateUrl: './obligation-form-dialog.component.html',
})
export class ObligationFormDialogComponent {
    private readonly obligationsStore = inject(ObligationsStore);
    private readonly householdStore = inject(HouseholdDirectoryStore);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly dialogRef = inject(MatDialogRef<ObligationFormDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<ObligationFormDialogData>(MAT_DIALOG_DATA);
    protected readonly categories = this.householdStore.categories;
    protected readonly destinations = this.householdStore.paymentDestinations;
    protected readonly members = this.householdStore.members;
    protected readonly defaultMonth = this.activeMonthStore.activeMonth;
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onSubmit(input: SaveObligationTemplateInput): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () => this.obligationsStore.saveTemplate(input),
            successMessage: input.id
                ? 'Zaktualizowano szablon zobowiązania.'
                : 'Dodano zobowiązanie.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
