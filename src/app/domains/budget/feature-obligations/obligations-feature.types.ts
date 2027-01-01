import { WritableSignal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MonthlyObligation, RateUpdateScope } from '../data/monthly-obligation.model';
import { ObligationTemplate } from '../data/obligation-template.model';

export interface ObligationFormDialogData {
    template: ObligationTemplate | null;
}

export interface RateUpdateScopeDialogData {
    obligation: MonthlyObligation;
}

export interface ConfirmDeleteTemplateDialogData {
    template: ObligationTemplate;
}

export interface RateUpdateFormModel {
    amountPln: string;
    scope: RateUpdateScope;
}

export interface RunObligationMutationOptions {
    action: () => Promise<unknown>;
    successMessage: string;
    snackBar: MatSnackBar;
    saving: WritableSignal<boolean>;
}
