import { Component, computed, inject, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { Member } from '@finances-app/shared/data/member.model';
import { runMutationWithSnackbar } from '@finances-app/shared/util-feedback/run-mutation-with-snackbar/run-mutation-with-snackbar';
import { BudgetAllocationFacade } from '../../data/budget-allocation/budget-allocation.facade';
import { BudgetIncomeStore } from '../../data/budget-income/budget-income.store';
import { MonthlyIncome } from '../../data/monthly-income.model';
import {
    AllocationBoardMember,
    PinToMemberEvent,
} from '../../ui-allocation-board/allocation-board.types';
import { AllocationBoardComponent } from '../../ui-allocation-board/allocation-board/allocation-board.component';
import { IncomeCardComponent } from '../../ui-income-card/income-card/income-card.component';
import { RatioSummaryMemberShare } from '../../ui-ratio-summary-bar/ratio-summary-bar.types';
import { RatioSummaryBarComponent } from '../../ui-ratio-summary-bar/ratio-summary-bar/ratio-summary-bar.component';
import { TransferSummaryMember } from '../../ui-transfer-summary-card/transfer-summary-card.types';
import { TransferSummaryCardComponent } from '../../ui-transfer-summary-card/transfer-summary-card/transfer-summary-card.component';
import { CustomShareBasisPointsMap, RatioMode } from '../../util-ratio/ratio.types';
import { IncomeDialogData } from '../budget-overview.types';
import { IncomeDialogComponent } from '../income-dialog/income-dialog.component';

@Component({
    selector: 'app-budget-overview-page',
    imports: [
        AllocationBoardComponent,
        IncomeCardComponent,
        MatAnchor,
        MatButton,
        MatIcon,
        MatProgressSpinner,
        RatioSummaryBarComponent,
        RouterLink,
        TransferSummaryCardComponent,
    ],
    templateUrl: './budget-overview-page.component.html',
    styleUrl: './budget-overview-page.component.scss',
})
export class BudgetOverviewPageComponent {
    private readonly incomeStore = inject(BudgetIncomeStore);
    private readonly allocationFacade = inject(BudgetAllocationFacade);
    private readonly dialog = inject(MatDialog);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly state = this.incomeStore.state;
    protected readonly obligationsState = this.allocationFacade.obligationsState;
    protected readonly memberSummaries = this.incomeStore.memberSummaries;
    protected readonly ratio = this.incomeStore.ratio;
    protected readonly allocationPlan = this.allocationFacade.allocationPlan;
    protected readonly ratioSummaryShares = computed<readonly RatioSummaryMemberShare[]>(() =>
        this.memberSummaries().map((summary) => ({
            memberId: summary.member.id,
            name: summary.member.name,
            colorHex: summary.member.colorHex,
            shareBasisPoints: summary.shareBasisPoints,
        })),
    );
    protected readonly allocationBoardMembers = computed<readonly AllocationBoardMember[]>(() =>
        this.memberSummaries().map((summary) => ({
            id: summary.member.id,
            name: summary.member.name,
            colorHex: summary.member.colorHex,
            shareBasisPoints: summary.shareBasisPoints,
        })),
    );
    protected readonly transferSummaryMembers = computed<readonly TransferSummaryMember[]>(() =>
        this.memberSummaries().map((summary) => ({
            id: summary.member.id,
            name: summary.member.name,
        })),
    );
    protected readonly ratioMode = computed<RatioMode>(
        () => this.incomeStore.settings()?.ratioMode ?? 'BY_INCOME',
    );
    protected readonly canCopyFromPreviousMonth = this.incomeStore.canCopyFromPreviousMonth;
    protected readonly busy = signal(false);

    protected onRetryLoad(): void {
        void this.incomeStore.reload();
    }

    protected onRetryObligations(): void {
        void this.allocationFacade.reloadObligations();
    }

    protected openAddIncome(member: Member): void {
        this.openIncomeDialog({
            income: null,
            memberId: member.id,
            memberName: member.name,
            yearMonth: this.incomeStore.activeMonth(),
        });
    }

    protected openEditIncome(member: Member, income: MonthlyIncome): void {
        this.openIncomeDialog({
            income,
            memberId: member.id,
            memberName: member.name,
            yearMonth: this.incomeStore.activeMonth(),
        });
    }

    protected async onDeleteIncome(income: MonthlyIncome): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.incomeStore.deleteIncome(income.id),
            successMessage: `Usunięto dochód „${income.title}”.`,
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onToggleReceived(income: MonthlyIncome): Promise<void> {
        const message =
            income.receivedAt === null
                ? `Oznaczono „${income.title}” jako otrzymany.`
                : `Oznaczono „${income.title}” jako oczekujący.`;

        await runMutationWithSnackbar({
            action: () => this.incomeStore.toggleReceived(income.id),
            successMessage: message,
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onCopyFromPreviousMonth(): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.incomeStore.copyRecurringFromPreviousMonth(),
            successMessage: 'Skopiowano stałe dochody z poprzedniego miesiąca.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onRatioModeChange(mode: RatioMode): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.incomeStore.setRatioMode(mode),
            successMessage:
                mode === 'CUSTOM'
                    ? 'Włączono własną proporcję podziału.'
                    : 'Przywrócono podział według dochodu.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onCustomSharesChange(shares: CustomShareBasisPointsMap): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.incomeStore.setRatioMode('CUSTOM', shares),
            successMessage: 'Zaktualizowano własną proporcję podziału.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onPinToMember(event: PinToMemberEvent): Promise<void> {
        await runMutationWithSnackbar({
            action: () =>
                this.allocationFacade.pinObligationToMember(event.obligationId, event.memberId),
            successMessage: 'Zaktualizowano przypisanie zobowiązania.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onMoveToJoint(obligationId: string): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.allocationFacade.setObligationJointAccount(obligationId),
            successMessage: 'Przeniesiono zobowiązanie na konto wspólne.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    protected async onResetToAuto(obligationId: string): Promise<void> {
        await runMutationWithSnackbar({
            action: () => this.allocationFacade.setObligationAuto(obligationId),
            successMessage: 'Przywrócono automatyczny podział zobowiązania.',
            snackBar: this.snackBar,
            saving: this.busy,
        });
    }

    private openIncomeDialog(data: IncomeDialogData): void {
        this.dialog.open(IncomeDialogComponent, {
            width: '440px',
            maxWidth: '94vw',
            data,
        });
    }
}
