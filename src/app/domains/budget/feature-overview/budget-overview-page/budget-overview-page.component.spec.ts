import { OverlayContainer } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DEFAULT_OPTIONS, MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { createOnboardingPayload } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    flushComponentUi,
    queryRequired,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BudgetIncomeRepository } from '../../data/budget-income.repository';
import { FakeBudgetIncomeRepository } from '../../data/budget-income/budget-income-repository.fake';
import { BudgetIncomeStore } from '../../data/budget-income/budget-income.store';
import { MonthlyIncome } from '../../data/monthly-income.model';
import { MonthlyObligation } from '../../data/monthly-obligation.model';
import { ObligationsRepository } from '../../data/obligations.repository';
import { FakeObligationsRepository } from '../../data/obligations/obligations-repository.fake';
import { BudgetOverviewPageComponent } from './budget-overview-page.component';
import { BudgetOverviewPageObject } from './budget-overview-page.po';

interface SetupOptions {
    failLoadWith?: Error;
    deferLoad?: boolean;
    seedIncomes?: MonthlyIncome[];
    seedObligations?: (member1Id: string, member2Id: string) => MonthlyObligation[];
}

describe('BudgetOverviewPageComponent', () => {
    let overlayContainer: Nullable<OverlayContainer> = null;
    let dialog: Nullable<MatDialog> = null;

    afterEach(() => {
        dialog?.closeAll();
        overlayContainer?.getContainerElement().replaceChildren();
        overlayContainer = null;
        dialog = null;
        vi.restoreAllMocks();
    });

    async function setup(options: SetupOptions = {}) {
        const householdRepo = new FakeHouseholdDirectoryRepository();
        const incomeRepo = new FakeBudgetIncomeRepository();
        const obligationsRepo = new FakeObligationsRepository();
        let resolveDeferred: Nullable<(rows: MonthlyIncome[]) => void> = null;

        await householdRepo.completeOnboarding(createOnboardingPayload());

        if (options.seedIncomes) {
            await incomeRepo.saveIncomes(options.seedIncomes);
        }

        if (options.seedObligations) {
            obligationsRepo.monthlyObligations = options
                .seedObligations(householdRepo.members[0].id, householdRepo.members[1].id)
                .map((item) => ({ ...item }));
        }

        if (options.failLoadWith) {
            incomeRepo.failNextLoadWith = options.failLoadWith;
        }

        if (options.deferLoad) {
            vi.spyOn(incomeRepo, 'getIncomesByMonth').mockReturnValueOnce(
                new Promise<MonthlyIncome[]>((resolve) => {
                    resolveDeferred = resolve;
                }),
            );
        }

        TestBed.configureTestingModule({
            imports: [BudgetOverviewPageComponent],
            providers: [
                provideRouter([]),
                { provide: HouseholdDirectoryRepository, useValue: householdRepo },
                { provide: BudgetIncomeRepository, useValue: incomeRepo },
                { provide: ObligationsRepository, useValue: obligationsRepo },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date('2026-11-15T12:00:00') },
                {
                    provide: MAT_DIALOG_DEFAULT_OPTIONS,
                    useValue: { enterAnimationDuration: '0ms', exitAnimationDuration: '0ms' },
                },
            ],
        });

        overlayContainer = TestBed.inject(OverlayContainer);
        dialog = TestBed.inject(MatDialog);

        const householdStore = TestBed.inject(HouseholdDirectoryStore);
        const activeMonthStore = TestBed.inject(ActiveMonthStore);
        const incomeStore = TestBed.inject(BudgetIncomeStore);

        await householdStore.ensureLoaded();

        const fixture: ComponentFixture<BudgetOverviewPageComponent> = TestBed.createComponent(
            BudgetOverviewPageComponent,
        );
        const page = new BudgetOverviewPageObject(fixture, fixture.nativeElement as HTMLElement);

        if (options.deferLoad) {
            fixture.detectChanges();
            await fixture.whenStable();
        } else {
            await flushComponentUi(fixture);
        }

        return {
            fixture,
            page,
            incomeStore,
            obligationsRepo,
            activeMonthStore,
            incomeRepo,
            member1: householdStore.members()[0],
            member2: householdStore.members()[1],
            resolveDeferred: (rows: MonthlyIncome[]) => resolveDeferred?.(rows),
        };
    }

    it('renders loading spinner and error alert with retry', async () => {
        const loadingSetup = await setup({ deferLoad: true });

        expect(loadingSetup.page.loadingSpinner).not.toBeNull();
        loadingSetup.resolveDeferred([]);
        await flushComponentUi(loadingSetup.fixture);
        expect(loadingSetup.page.loadingSpinner).toBeNull();
    });

    it('shows error state when loading fails and recovers on retry', async () => {
        const { page } = await setup({ failLoadWith: new Error('Brak dostępu') });

        expect(page.errorAlert).not.toBeNull();
        await page.clickRetryLoad();
        expect(page.errorAlert).toBeNull();
    });

    it('adds multiple incomes per partner and recalculates ratio bar live', async () => {
        const { page } = await setup();

        expect(page.member1Percent).toBe('50,00%');
        expect(page.member2Percent).toBe('50,00%');

        await page.openAddIncome('member1');
        await page.fillAndSubmitIncomeDialog('Pensja', '8 000', '10');

        await page.openAddIncome('member1');
        await page.fillAndSubmitIncomeDialog('Premia', '1 000', '25');

        await page.openAddIncome('member2');
        await page.fillAndSubmitIncomeDialog('Pensja', '6 000', '10');

        expect(page.member1Percent).toBe('60,00%');
        expect(page.member2Percent).toBe('40,00%');
    });

    it('switches to CUSTOM mode and reverts to BY_INCOME in one click', async () => {
        const { page } = await setup();

        await page.openAddIncome('member1');
        await page.fillAndSubmitIncomeDialog('Pensja', '9000', '10');
        await page.openAddIncome('member2');
        await page.fillAndSubmitIncomeDialog('Pensja', '6000', '10');

        expect(page.member1Percent).toBe('60,00%');

        await page.selectRatioMode('CUSTOM');
        await page.setCustomPercent('55');

        expect(page.member1Percent).toBe('55,00%');
        expect(page.member2Percent).toBe('45,00%');

        await page.selectRatioMode('BY_INCOME');

        expect(page.member1Percent).toBe('60,00%');
        expect(page.member2Percent).toBe('40,00%');
    });

    it('copies recurring incomes from previous month and isolates edits by month', async () => {
        const { page, activeMonthStore, incomeStore, fixture } = await setup();

        await page.openAddIncome('member1');
        await page.fillAndSubmitIncomeDialog('Pensja', '9000', '10');

        const novIncomeId = incomeStore.incomes()[0].id;

        activeMonthStore.setMonth('2026-12');
        await flushComponentUi(fixture);

        expect(page.copyRecurringButton).not.toBeNull();
        await page.clickCopyRecurring();

        expect(page.copyRecurringButton).toBeNull();
        expect(incomeStore.incomes()).toHaveLength(1);

        const decIncomeId = incomeStore.incomes()[0].id;

        expect(decIncomeId).not.toBe(novIncomeId);

        await page.openEditIncome(decIncomeId);
        await page.fillAndSubmitIncomeDialog('Pensja grudzień', '10000', '10');

        activeMonthStore.setMonth('2026-11');
        await flushComponentUi(fixture);

        expect(incomeStore.incomes().find((item) => item.id === novIncomeId)?.amountCents).toBe(
            900_000,
        );
    });

    it('toggles received status and deletes an income from the card', async () => {
        const { page, incomeStore, fixture } = await setup();

        await page.openAddIncome('member1');
        await page.fillAndSubmitIncomeDialog('Pensja', '7500', '10');

        const incomeId = incomeStore.incomes()[0].id;

        await page.clickToggleReceived(incomeId);
        expect(
            queryRequired<HTMLButtonElement>(
                fixture.nativeElement as HTMLElement,
                `[data-testid="toggle-received-${incomeId}"]`,
            ).textContent,
        ).toContain('Otrzymano');

        await page.clickDeleteIncome(incomeId);
        expect(incomeStore.incomes()).toHaveLength(0);
    });

    it('renders allocation board and updates assignment live when reassigning a bill', async () => {
        const { fixture, obligationsRepo, member2 } = await setup({
            seedObligations: (member1Id) => [
                {
                    id: 'bill-hoa',
                    createdAt: 1_000,
                    updatedAt: 1_000,
                    deletedAt: null,
                    yearMonth: '2026-11',
                    templateId: 'tpl-hoa',
                    name: 'Czynsz',
                    categoryId: 'cat-1',
                    kind: 'FIXED_BILL',
                    dueDate: '2026-11-10',
                    paymentDestinationId: 'dest-1',
                    plannedAmountCents: 100_000,
                    actualAmountCents: null,
                    amountStatus: 'CONFIRMED',
                    payerMode: 'PINNED_MEMBER',
                    assignedMemberId: member1Id,
                    paymentStatus: 'PENDING',
                    paidAt: null,
                    paymentNote: '',
                    deltaAdjustmentExpenseId: null,
                },
                {
                    id: 'bill-food',
                    createdAt: 1_000,
                    updatedAt: 1_000,
                    deletedAt: null,
                    yearMonth: '2026-11',
                    templateId: 'tpl-food',
                    name: 'Jedzenie',
                    categoryId: 'cat-2',
                    kind: 'JOINT_POOL',
                    dueDate: '2026-11-01',
                    paymentDestinationId: 'dest-joint',
                    plannedAmountCents: 200_000,
                    actualAmountCents: null,
                    amountStatus: 'CONFIRMED',
                    payerMode: 'JOINT_ACCOUNT',
                    assignedMemberId: null,
                    paymentStatus: 'PENDING',
                    paidAt: null,
                    paymentNote: '',
                    deltaAdjustmentExpenseId: null,
                },
            ],
        });
        const root = fixture.nativeElement as HTMLElement;

        expect(
            queryRequired<HTMLElement>(root, '[data-testid="column-member-1"]').textContent,
        ).toContain('Czynsz');
        expect(
            queryRequired<HTMLElement>(root, '[data-testid="column-joint"]').textContent,
        ).toContain('Jedzenie');

        queryRequired<HTMLButtonElement>(
            root,
            'button[data-testid="bill-actions-bill-hoa"]',
        ).click();
        await flushComponentUi(fixture);

        queryRequired<HTMLButtonElement>(
            document,
            `button[data-testid="reassign-member-${member2.id}-bill-hoa"]`,
        ).click();
        await flushComponentUi(fixture);

        expect(obligationsRepo.monthlyObligations[0].payerMode).toBe('PINNED_MEMBER');
        expect(obligationsRepo.monthlyObligations[0].assignedMemberId).toBe(member2.id);
        expect(
            queryRequired<HTMLElement>(root, '[data-testid="column-member-2"]').textContent,
        ).toContain('Czynsz');
    });
});
