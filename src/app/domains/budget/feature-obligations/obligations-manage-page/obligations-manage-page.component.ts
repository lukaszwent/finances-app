import { Component, computed, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTab, MatTabGroup } from '@angular/material/tabs';
import { RouterLink } from '@angular/router';
import { ActiveMonthStore } from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { MonthPickerComponent } from '@finances-app/shared/ui-month-picker/month-picker/month-picker.component';
import { MonthlyObligation, ObligationsState } from '../../data/monthly-obligation.model';
import { ObligationTemplate } from '../../data/obligation-template.model';
import { ObligationsStore } from '../../data/obligations/obligations.store';
import { MonthlyObligationListComponent } from '../../ui-monthly-obligation-list/monthly-obligation-list/monthly-obligation-list.component';
import { ObligationTemplateListComponent } from '../../ui-obligation-template-list/obligation-template-list/obligation-template-list.component';
import { ConfirmDeleteTemplateDialogComponent } from '../confirm-delete-template-dialog/confirm-delete-template-dialog.component';
import { ObligationFormDialogComponent } from '../obligation-form-dialog/obligation-form-dialog.component';
import {
    ConfirmDeleteTemplateDialogData,
    ObligationFormDialogData,
    RateUpdateScopeDialogData,
} from '../obligations-feature.types';
import { RateUpdateScopeDialogComponent } from '../rate-update-scope-dialog/rate-update-scope-dialog.component';
import { runObligationMutation } from '../run-obligation-mutation/run-obligation-mutation';

@Component({
    selector: 'app-obligations-manage-page',
    imports: [
        MatButton,
        MatProgressSpinner,
        MatTab,
        MatTabGroup,
        MonthlyObligationListComponent,
        MonthPickerComponent,
        ObligationTemplateListComponent,
        RouterLink,
    ],
    templateUrl: './obligations-manage-page.component.html',
    styleUrl: './obligations-manage-page.component.scss',
})
export class ObligationsManagePageComponent {
    private readonly obligationsStore = inject(ObligationsStore);
    private readonly householdStore = inject(HouseholdDirectoryStore);
    private readonly activeMonthStore = inject(ActiveMonthStore);
    private readonly dialog = inject(MatDialog);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly activeMonth = this.activeMonthStore.activeMonth;
    protected readonly isCurrentMonth = this.activeMonthStore.isCurrentMonth;
    protected readonly templates = this.obligationsStore.templates;
    protected readonly monthlyObligations = this.obligationsStore.monthlyObligations;
    protected readonly categories = this.householdStore.categories;
    protected readonly destinations = this.householdStore.paymentDestinations;
    protected readonly members = this.householdStore.members;
    protected readonly saving = signal(false);
    protected readonly pageState = computed<ObligationsState>(() => this.resolvePageState());

    constructor() {
        void this.obligationsStore.ensureLoaded();
        void this.householdStore.ensureLoaded();
    }

    protected onRetryLoad(): void {
        void this.obligationsStore.reload();
        void this.householdStore.reload();
    }

    protected onPreviousMonth(): void {
        this.activeMonthStore.previousMonth();
    }

    protected onNextMonth(): void {
        this.activeMonthStore.nextMonth();
    }

    protected onResetMonth(): void {
        this.activeMonthStore.resetToCurrentMonth();
    }

    protected openAddTemplate(): void {
        this.openFormDialog({ template: null });
    }

    protected openEditTemplate(template: ObligationTemplate): void {
        this.openFormDialog({ template });
    }

    protected openDeleteTemplate(template: ObligationTemplate): void {
        const data: ConfirmDeleteTemplateDialogData = { template };

        this.dialog.open(ConfirmDeleteTemplateDialogComponent, {
            width: '400px',
            maxWidth: '94vw',
            data,
        });
    }

    protected openChangeAmount(obligation: MonthlyObligation): void {
        const data: RateUpdateScopeDialogData = { obligation };

        this.dialog.open(RateUpdateScopeDialogComponent, {
            width: '440px',
            maxWidth: '94vw',
            data,
        });
    }

    protected async onActivateSkipped(obligation: MonthlyObligation): Promise<void> {
        await runObligationMutation({
            action: () => this.obligationsStore.activateSkippedObligation(obligation.id),
            successMessage: `Aktywowano cykl dla: ${obligation.name}.`,
            snackBar: this.snackBar,
            saving: this.saving,
        });
    }

    private resolvePageState(): ObligationsState {
        const obligationsState = this.obligationsStore.state();
        const householdState = this.householdStore.state();

        if (obligationsState.status === 'error') {
            return obligationsState;
        }

        if (householdState.status === 'error') {
            return householdState;
        }

        if (obligationsState.status === 'success' && householdState.status === 'success') {
            return { status: 'success' };
        }

        return { status: 'loading' };
    }

    private openFormDialog(data: ObligationFormDialogData): void {
        this.dialog.open(ObligationFormDialogComponent, {
            width: '460px',
            maxWidth: '94vw',
            data,
        });
    }
}
