import { Component, inject, signal } from '@angular/core';
import { form, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
    MAT_DIALOG_DATA,
    MatDialogContent,
    MatDialogRef,
    MatDialogTitle,
} from '@angular/material/dialog';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { centsToPlnNumber } from '@finances-app/shared/util-money/cents-to-pln-number/cents-to-pln-number';
import { RateUpdateScope } from '../../data/monthly-obligation.model';
import { ObligationsStore } from '../../data/obligations/obligations.store';
import { parseNonNegativePlnCents } from '../../util-obligations/obligation-input-parsers/obligation-input-parsers';
import { RateUpdateFormModel, RateUpdateScopeDialogData } from '../obligations-feature.types';

@Component({
    selector: 'app-rate-update-scope-dialog',
    imports: [
        FormActionsComponent,
        MatButton,
        MatDialogContent,
        MatDialogTitle,
        MatRadioButton,
        MatRadioGroup,
        TextFieldComponent,
    ],
    templateUrl: './rate-update-scope-dialog.component.html',
    styleUrl: './rate-update-scope-dialog.component.scss',
})
export class RateUpdateScopeDialogComponent {
    private readonly obligationsStore = inject(ObligationsStore);
    private readonly dialogRef = inject(MatDialogRef<RateUpdateScopeDialogComponent>);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly data = inject<RateUpdateScopeDialogData>(MAT_DIALOG_DATA);
    protected readonly saving = signal(false);
    protected readonly model = signal<RateUpdateFormModel>({
        amountPln: centsToPlnNumber(this.data.obligation.plannedAmountCents).toFixed(2),
        scope: 'CURRENT_MONTH_ONLY',
    });
    protected readonly rateForm = this.createRateForm();

    protected close(): void {
        this.dialogRef.close();
    }

    protected onScopeChange(scope: RateUpdateScope): void {
        this.model.update((current) => ({ ...current, scope }));
    }

    protected async onSubmit(): Promise<void> {
        if (this.rateForm().invalid() || this.saving()) {
            return;
        }

        const current = this.model();
        const amountCents = parseNonNegativePlnCents(current.amountPln);

        if (amountCents === null) {
            return;
        }

        const effectiveScope: RateUpdateScope = this.data.obligation.templateId
            ? current.scope
            : 'CURRENT_MONTH_ONLY';
        const success = await runMutationWithSnackbar({
            action: () =>
                this.obligationsStore.updateObligationAmount({
                    obligationId: this.data.obligation.id,
                    amountCents,
                    scope: effectiveScope,
                    amountStatus: 'CONFIRMED',
                }),
            successMessage:
                effectiveScope === 'CURRENT_AND_FUTURE_TEMPLATE'
                    ? 'Zaktualizowano bieżący miesiąc i szablon na przyszłość.'
                    : 'Zaktualizowano kwotę na bieżący miesiąc.',
            snackBar: this.snackBar,
            saving: this.saving,
        });

        if (success) {
            this.dialogRef.close();
        }
    }

    private createRateForm() {
        return form(this.model, (path) => {
            validate(path.amountPln, ({ value }) => {
                if (parseNonNegativePlnCents(value()) === null) {
                    return { kind: 'invalidAmount', message: 'Podaj poprawną kwotę (np. 350,00).' };
                }

                return null;
            });
        });
    }
}
