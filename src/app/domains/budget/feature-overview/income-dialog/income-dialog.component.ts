import { Component, inject, signal } from '@angular/core';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BudgetIncomeStore } from '../../data/budget-income/budget-income.store';
import { SaveMonthlyIncomeInput } from '../../data/monthly-income.model';
import { IncomeFormComponent } from '../../ui-income-form/income-form/income-form.component';
import { IncomeDialogData } from '../budget-overview.types';

const SNACKBAR_SUCCESS_MS = 3_000;
const SNACKBAR_ERROR_MS = 5_000;

@Component({
    selector: 'app-income-dialog',
    imports: [IncomeFormComponent, MatDialogContent, MatDialogTitle],
    templateUrl: './income-dialog.component.html',
})
export class IncomeDialogComponent {
    private readonly store = inject(BudgetIncomeStore);
    private readonly dialogRef = inject(MatDialogRef<IncomeDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<IncomeDialogData>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);

    protected close(): void {
        this.dialogRef.close();
    }

    protected async onSubmit(input: SaveMonthlyIncomeInput): Promise<void> {
        this.saving.set(true);

        try {
            await this.store.saveIncome(input);
            this.snackBar.open(input.id ? 'Zaktualizowano dochód.' : 'Dodano dochód.', 'OK', {
                duration: SNACKBAR_SUCCESS_MS,
            });
            this.dialogRef.close();
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : 'Nie udało się zapisać dochodu.';

            this.snackBar.open(message, 'Zamknij', { duration: SNACKBAR_ERROR_MS });
        } finally {
            this.saving.set(false);
        }
    }
}
