import { TestBed } from '@angular/core/testing';
import { CURRENT_DATE_PROVIDER } from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { createOnboardingPayload } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BudgetIncomeRepository } from '../budget-income.repository';
import { FakeBudgetIncomeRepository } from '../budget-income/budget-income-repository.fake';
import { BudgetIncomeStore } from '../budget-income/budget-income.store';
import { MonthlyObligation } from '../monthly-obligation.model';
import { ObligationsRepository } from '../obligations.repository';
import { FakeObligationsRepository } from '../obligations/obligations-repository.fake';
import { BudgetAllocationFacade } from './budget-allocation.facade';

function buildMonthlyObligation(overrides: Partial<MonthlyObligation> = {}): MonthlyObligation {
    return {
        id: 'obl-1',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        yearMonth: '2026-11',
        templateId: 'tpl-1',
        name: 'Czynsz',
        categoryId: 'cat-1',
        kind: 'FIXED_BILL',
        dueDate: '2026-11-10',
        paymentDestinationId: 'dest-1',
        plannedAmountCents: 100_000,
        actualAmountCents: null,
        amountStatus: 'CONFIRMED',
        payerMode: 'AUTO_OPTIMAL',
        assignedMemberId: null,
        paymentStatus: 'PENDING',
        paidAt: null,
        paymentNote: '',
        deltaAdjustmentExpenseId: null,
        ...overrides,
    };
}

describe('BudgetAllocationFacade', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(seedObligations: readonly MonthlyObligation[] = []) {
        const householdRepo = new FakeHouseholdDirectoryRepository();
        const incomeRepo = new FakeBudgetIncomeRepository();
        const obligationsRepo = new FakeObligationsRepository();

        await householdRepo.completeOnboarding(createOnboardingPayload());

        const member1 = householdRepo.members[0];
        const member2 = householdRepo.members[1];

        incomeRepo.incomes = [
            {
                id: 'inc-1',
                createdAt: 1_000,
                updatedAt: 1_000,
                deletedAt: null,
                yearMonth: '2026-11',
                memberId: member1.id,
                title: 'Pensja Jan',
                amountCents: 900_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
                receivedAt: null,
            },
            {
                id: 'inc-2',
                createdAt: 1_000,
                updatedAt: 1_000,
                deletedAt: null,
                yearMonth: '2026-11',
                memberId: member2.id,
                title: 'Pensja Ania',
                amountCents: 600_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
                receivedAt: null,
            },
        ];
        obligationsRepo.monthlyObligations = seedObligations.map((item) => ({ ...item }));

        TestBed.configureTestingModule({
            providers: [
                { provide: HouseholdDirectoryRepository, useValue: householdRepo },
                { provide: BudgetIncomeRepository, useValue: incomeRepo },
                { provide: ObligationsRepository, useValue: obligationsRepo },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date('2026-11-15T12:00:00') },
            ],
        });

        const facade = TestBed.inject(BudgetAllocationFacade);
        const incomeStore = TestBed.inject(BudgetIncomeStore);

        await facade.ensureLoaded();

        return { facade, incomeStore, obligationsRepo, member1, member2 };
    }

    it('computes the reference allocation plan from incomes and obligations', async () => {
        const { facade } = await setup([
            buildMonthlyObligation({
                id: 'mortgage',
                name: 'Kredyt',
                plannedAmountCents: 350_000,
            }),
            buildMonthlyObligation({
                id: 'insurance',
                name: 'Ubezpieczenie',
                plannedAmountCents: 20_000,
            }),
            buildMonthlyObligation({
                id: 'hoa',
                name: 'Czynsz',
                plannedAmountCents: 80_000,
            }),
            buildMonthlyObligation({
                id: 'electricity',
                name: 'Prąd',
                kind: 'VARIABLE_BILL',
                plannedAmountCents: 30_000,
            }),
            buildMonthlyObligation({
                id: 'food',
                name: 'Jedzenie',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 220_000,
            }),
        ]);
        const plan = facade.allocationPlan();

        expect(plan).not.toBeNull();
        expect(plan?.totalCostCents).toBe(700_000);
        expect(plan?.member1TargetCents).toBe(420_000);
        expect(plan?.member2TargetCents).toBe(280_000);
        expect(plan?.jointPoolTotalCents).toBe(220_000);
        expect(plan?.balancingTransfer).toBeNull();
        expect(
            (plan?.member1DirectCents ?? 0) +
                (plan?.member1JointDepositCents ?? 0) +
                (plan?.member2DirectCents ?? 0) +
                (plan?.member2JointDepositCents ?? 0),
        ).toBe(700_000);
    });

    it('recalculates target shares immediately when income ratio changes', async () => {
        const { facade, incomeStore } = await setup([
            buildMonthlyObligation({
                id: 'food',
                name: 'Jedzenie',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 200_000,
            }),
        ]);

        expect(facade.allocationPlan()?.member1TargetCents).toBe(120_000);

        await incomeStore.setRatioMode('CUSTOM', 5_000);

        expect(facade.allocationPlan()?.member1TargetCents).toBe(100_000);
        expect(facade.allocationPlan()?.member2TargetCents).toBe(100_000);
    });

    it('persists pin, joint account, and auto reassignment actions and recalculates plan live', async () => {
        const { facade, obligationsRepo, member1 } = await setup([
            buildMonthlyObligation({
                id: 'hoa',
                name: 'Czynsz',
                plannedAmountCents: 100_000,
            }),
            buildMonthlyObligation({
                id: 'food',
                name: 'Jedzenie',
                kind: 'JOINT_POOL',
                payerMode: 'JOINT_ACCOUNT',
                plannedAmountCents: 200_000,
            }),
        ]);

        await facade.pinObligationToMember('hoa', member1.id);

        expect(obligationsRepo.monthlyObligations[0].payerMode).toBe('PINNED_MEMBER');
        expect(obligationsRepo.monthlyObligations[0].assignedMemberId).toBe(member1.id);
        expect(facade.allocationPlan()?.member1Bills[0]?.isPinned).toBe(true);

        await facade.setObligationJointAccount('hoa');

        expect(obligationsRepo.monthlyObligations[0].payerMode).toBe('JOINT_ACCOUNT');
        expect(obligationsRepo.monthlyObligations[0].assignedMemberId).toBeNull();
        expect(facade.allocationPlan()?.jointPoolTotalCents).toBe(300_000);

        await facade.setObligationAuto('hoa');

        expect(obligationsRepo.monthlyObligations[0].payerMode).toBe('AUTO_OPTIMAL');
        expect(obligationsRepo.monthlyObligations[0].assignedMemberId).toBeNull();
        expect(facade.allocationPlan()?.jointPoolTotalCents).toBe(200_000);
    });
});
