import { Component, inject, signal } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { BudgetIncomeStore } from '../../data/budget-income/budget-income.store';
import { SaveMonthlyIncomeInput } from '../../data/monthly-income.model';
import { IncomeFormComponent } from '../../ui-income-form/income-form/income-form.component';
import { IncomeDialogData } from '../budget-overview.types';

@Component({
    selector: 'app-income-dialog',
    imports: [IncomeFormComponent, MatDialogContent, MatDialogTitle],
    templateUrl: './income-dialog.component.html',
})
export class IncomeDialogComponent {
    private readonly incomeStore = inject(BudgetIncomeStore);
    private readonly dialogRef = inject(MatDialogRef<IncomeDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<IncomeDialogData>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onSubmit(input: SaveMonthlyIncomeInput): Promise<void> {
        const success = await runMutationWithSnackbar({
            action: () => this.incomeStore.saveIncome(input),
            successMessage: input.id ? 'Zaktualizowano dochód.' : 'Dodano dochód.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }
}
