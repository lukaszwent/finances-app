import { Component, computed, inject, signal } from '@angular/core';
import { MatAnchor, MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { Member } from '@finances-app/shared/data/member.model';
import { BudgetAllocationFacade } from '../../data/budget-allocation/budget-allocation.facade';
import { BudgetIncomeStore } from '../../data/budget-income/budget-income.store';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { PinToMemberEvent } from '../../ui-allocation-board/allocation-board.types';
import { AllocationBoardComponent } from '../../ui-allocation-board/allocation-board/allocation-board.component';
import { IncomeCardComponent } from '../../ui-income-card/income-card/income-card.component';
import { RatioSummaryBarComponent } from '../../ui-ratio-summary-bar/ratio-summary-bar/ratio-summary-bar.component';
import { TransferSummaryCardComponent } from '../../ui-transfer-summary-card/transfer-summary-card/transfer-summary-card.component';
import { RatioMode } from '../../util-ratio/ratio.types';
import { IncomeDialogData } from '../budget-overview.types';
import { IncomeDialogComponent } from '../income-dialog/income-dialog.component';

const SNACKBAR_SUCCESS_MS = 3_000;
const SNACKBAR_ERROR_MS = 5_000;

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
    private readonly householdStore = inject(HouseholdDirectoryStore);
    private readonly dialog = inject(MatDialog);
    private readonly snackBar = inject(MatSnackBar);

    protected readonly state = this.incomeStore.state;
    protected readonly obligationsState = this.allocationFacade.obligationsState;
    protected readonly allocationPlan = this.allocationFacade.allocationPlan;
    protected readonly members = this.householdStore.members;
    protected readonly member1 = computed(() => this.members()[0] ?? null);
    protected readonly member2 = computed(() => this.members()[1] ?? null);
    protected readonly member1Incomes = this.incomeStore.member1Incomes;
    protected readonly member2Incomes = this.incomeStore.member2Incomes;
    protected readonly member1TotalCents = this.incomeStore.member1TotalCents;
    protected readonly member2TotalCents = this.incomeStore.member2TotalCents;
    protected readonly ratio = this.incomeStore.ratio;
    protected readonly ratioMode = computed<RatioMode>(
        () => this.incomeStore.settings()?.ratioMode ?? 'BY_INCOME',
    );
    protected readonly canCopyFromPreviousMonth = this.incomeStore.canCopyFromPreviousMonth;
    protected readonly busy = signal(false);

    constructor() {
        void this.allocationFacade.ensureLoaded();
    }

    protected onRetryLoad(): void {
        void this.incomeStore.reload();
    }

    protected onRetryObligations(): void {
        void this.allocationFacade.reloadObligations();
    }

    protected async onPinToMember(event: PinToMemberEvent): Promise<void> {
        await this.executeWithFeedback(
            () => this.allocationFacade.pinObligationToMember(event.obligationId, event.memberId),
            'Przypisano rachunek do wybranej osoby.',
        );
    }

    protected async onMoveToJoint(obligationId: string): Promise<void> {
        await this.executeWithFeedback(
            () => this.allocationFacade.setObligationJointAccount(obligationId),
            'Przeniesiono rachunek na konto wspólne.',
        );
    }

    protected async onResetToAuto(obligationId: string): Promise<void> {
        await this.executeWithFeedback(
            () => this.allocationFacade.setObligationAuto(obligationId),
            'Przywrócono automatyczny podział rachunku.',
        );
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
        await this.executeWithFeedback(
            () => this.incomeStore.deleteIncome(income.id),
            `Usunięto dochód „${income.title}”.`,
        );
    }

    protected async onToggleReceived(income: MonthlyIncome): Promise<void> {
        const message =
            income.receivedAt === null
                ? `Oznaczono „${income.title}” jako otrzymany.`
                : `Oznaczono „${income.title}” jako oczekujący.`;

        await this.executeWithFeedback(() => this.incomeStore.toggleReceived(income.id), message);
    }

    protected async onCopyFromPreviousMonth(): Promise<void> {
        await this.executeWithFeedback(async () => {
            await this.incomeStore.copyRecurringFromPreviousMonth();
        }, 'Skopiowano stałe dochody z poprzedniego miesiąca.');
    }

    protected async onRatioModeChange(mode: RatioMode): Promise<void> {
        await this.executeWithFeedback(
            () => this.incomeStore.setRatioMode(mode),
            mode === 'CUSTOM'
                ? 'Włączono własną proporcję podziału.'
                : 'Przywrócono podział według dochodu.',
        );
    }

    protected async onCustomShareChange(shareBpsMember1: number): Promise<void> {
        await this.executeWithFeedback(
            () => this.incomeStore.setRatioMode('CUSTOM', shareBpsMember1),
            'Zaktualizowano własną proporcję podziału.',
        );
    }

    private openIncomeDialog(data: IncomeDialogData): void {
        this.dialog.open(IncomeDialogComponent, {
            width: '440px',
            maxWidth: '94vw',
            data,
        });
    }

    private async executeWithFeedback(
        action: () => Promise<unknown>,
        successMessage: string,
    ): Promise<void> {
        this.busy.set(true);

        try {
            await action();
            this.snackBar.open(successMessage, 'OK', { duration: SNACKBAR_SUCCESS_MS });
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : 'Wystąpił błąd podczas zapisu.';

            this.snackBar.open(message, 'Zamknij', { duration: SNACKBAR_ERROR_MS });
        } finally {
            this.busy.set(false);
        }
    }
}
