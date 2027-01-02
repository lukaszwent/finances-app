import { TestBed } from '@angular/core/testing';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { createOnboardingPayload } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BudgetIncomeRepository } from '../budget-income.repository';
import { MonthlyIncome } from '../monthly-income.model';
import { FakeBudgetIncomeRepository } from './budget-income-repository.fake';
import { BudgetIncomeStore } from './budget-income.store';

describe('BudgetIncomeStore', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(nowIso = '2026-11-15T12:00:00') {
        const householdRepo = new FakeHouseholdDirectoryRepository();
        const incomeRepo = new FakeBudgetIncomeRepository();

        await householdRepo.completeOnboarding(createOnboardingPayload());

        TestBed.configureTestingModule({
            providers: [
                { provide: HouseholdDirectoryRepository, useValue: householdRepo },
                { provide: BudgetIncomeRepository, useValue: incomeRepo },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date(nowIso) },
            ],
        });

        const householdStore = TestBed.inject(HouseholdDirectoryStore);
        const activeMonthStore = TestBed.inject(ActiveMonthStore);
        const store = TestBed.inject(BudgetIncomeStore);

        await householdStore.ensureLoaded();
        await store.ensureLoaded();

        return {
            store,
            activeMonthStore,
            incomeRepo,
            member1: householdStore.members()[0],
            member2: householdStore.members()[1],
        };
    }

    it('aggregates multiple incomes per partner and computes live household ratio', async () => {
        const { store, member1, member2 } = await setup();

        expect(store.ratio().isFallbackEqual).toBe(true);
        expect(store.ratio().shares.map((share) => share.shareBasisPoints)).toEqual([5_000, 5_000]);

        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member1.id,
            title: 'Pensja',
            amountCents: 800_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });
        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member1.id,
            title: 'Premia',
            amountCents: 100_000,
            expectedDayOfMonth: 25,
            isRecurringDefault: false,
        });
        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member2.id,
            title: 'Pensja',
            amountCents: 600_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });

        expect(store.memberSummaries()[0].incomes).toHaveLength(2);
        expect(store.memberSummaries()[0].totalCents).toBe(900_000);
        expect(store.memberSummaries()[1].totalCents).toBe(600_000);
        expect(store.ratio().shares.map((share) => share.shareBasisPoints)).toEqual([6_000, 4_000]);
        expect(store.ratio().isFallbackEqual).toBe(false);
    });

    it('validates title, amount, and expected payday before saving', async () => {
        const { store, member1 } = await setup();

        await expect(
            store.saveIncome({
                yearMonth: '2026-11',
                memberId: member1.id,
                title: '   ',
                amountCents: 100_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
            }),
        ).rejects.toThrow('Podaj nazwę źródła dochodu.');

        await expect(
            store.saveIncome({
                yearMonth: '2026-11',
                memberId: member1.id,
                title: 'Pensja',
                amountCents: -100,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
            }),
        ).rejects.toThrow('Kwota dochodu');

        await expect(
            store.saveIncome({
                yearMonth: '2026-11',
                memberId: member1.id,
                title: 'Pensja',
                amountCents: 100_000,
                expectedDayOfMonth: 32,
                isRecurringDefault: true,
            }),
        ).rejects.toThrow('1–31');
    });

    it('toggles received status and deletes incomes cleanly', async () => {
        const { store, member1 } = await setup('2026-11-12T08:30:00');
        const created = await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member1.id,
            title: 'Pensja',
            amountCents: 500_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });

        expect(created.receivedAt).toBeNull();

        const received = await store.toggleReceived(created.id);

        expect(received.receivedAt).toBe('2026-11-12');

        const pending = await store.toggleReceived(created.id);

        expect(pending.receivedAt).toBeNull();

        await store.deleteIncome(created.id);
        expect(store.incomes()).toHaveLength(0);
    });

    it('copies only recurring incomes from previous month with new IDs and resets receivedAt', async () => {
        const { store, activeMonthStore, member1, member2 } = await setup();

        const novSalary = await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member1.id,
            title: 'Pensja Jan',
            amountCents: 900_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
            receivedAt: '2026-11-10',
        });

        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member2.id,
            title: 'Jednorazowa premia',
            amountCents: 200_000,
            expectedDayOfMonth: 25,
            isRecurringDefault: false,
            receivedAt: '2026-11-25',
        });

        activeMonthStore.setMonth('2026-12');
        await store.ensureLoaded();

        expect(store.canCopyFromPreviousMonth()).toBe(true);
        expect(store.incomes()).toHaveLength(0);

        const copiedCount = await store.copyRecurringFromPreviousMonth();

        expect(copiedCount).toBe(1);
        expect(store.canCopyFromPreviousMonth()).toBe(false);
        expect(store.incomes()).toHaveLength(1);
        expect(store.incomes()[0].id).not.toBe(novSalary.id);
        expect(store.incomes()[0].yearMonth).toBe('2026-12');
        expect(store.incomes()[0].receivedAt).toBeNull();

        // Editing December must not touch November
        await store.saveIncome({
            id: store.incomes()[0].id,
            yearMonth: '2026-12',
            memberId: member1.id,
            title: 'Pensja Jan po podwyżce',
            amountCents: 1_000_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });

        activeMonthStore.setMonth('2026-11');
        await store.ensureLoaded();

        expect(store.incomes().find((item) => item.id === novSalary.id)?.amountCents).toBe(900_000);
    });

    it('switches between CUSTOM and BY_INCOME modes per month', async () => {
        const { store, activeMonthStore, member1, member2 } = await setup();

        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member1.id,
            title: 'Pensja',
            amountCents: 900_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });
        await store.saveIncome({
            yearMonth: '2026-11',
            memberId: member2.id,
            title: 'Pensja',
            amountCents: 600_000,
            expectedDayOfMonth: 10,
            isRecurringDefault: true,
        });

        await store.setRatioMode('CUSTOM', { [member1.id]: 5_500, [member2.id]: 4_500 });
        expect(store.settings()?.ratioMode).toBe('CUSTOM');
        expect(store.ratio().shares.map((share) => share.shareBasisPoints)).toEqual([5_500, 4_500]);

        activeMonthStore.setMonth('2026-12');
        await store.ensureLoaded();
        expect(store.settings()).toBeNull();

        activeMonthStore.setMonth('2026-11');
        await store.ensureLoaded();
        expect(store.ratio().shares.map((share) => share.shareBasisPoints)).toEqual([5_500, 4_500]);

        await store.setRatioMode('BY_INCOME');
        expect(store.settings()?.ratioMode).toBe('BY_INCOME');
        expect(store.ratio().shares.map((share) => share.shareBasisPoints)).toEqual([6_000, 4_000]);
    });

    it('ignores stale month responses when switching months rapidly', async () => {
        const { store, activeMonthStore, incomeRepo } = await setup();
        let resolveNov!: (rows: MonthlyIncome[]) => void;
        let novDeferredUsed = false;

        vi.spyOn(incomeRepo, 'getIncomesByMonth').mockImplementation((month) => {
            if (month === '2026-11' && !novDeferredUsed) {
                novDeferredUsed = true;

                return new Promise<MonthlyIncome[]>((resolve) => {
                    resolveNov = resolve;
                });
            }

            if (month === '2026-12') {
                return Promise.resolve([
                    {
                        id: 'dec-1',
                        createdAt: 1,
                        updatedAt: 1,
                        deletedAt: null,
                        yearMonth: '2026-12',
                        memberId: 'member-1',
                        title: 'Pensja Grudzień',
                        amountCents: 700_000,
                        expectedDayOfMonth: 10,
                        isRecurringDefault: true,
                        receivedAt: null,
                    },
                ]);
            }

            return Promise.resolve([]);
        });

        const novPromise = store.reload();

        activeMonthStore.setMonth('2026-12');
        await store.ensureLoaded();

        resolveNov([
            {
                id: 'nov-1',
                createdAt: 1,
                updatedAt: 1,
                deletedAt: null,
                yearMonth: '2026-11',
                memberId: 'member-1',
                title: 'Stare Listopad',
                amountCents: 100_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
                receivedAt: null,
            },
        ]);
        await novPromise;

        expect(store.incomes().map((item) => item.id)).toEqual(['dec-1']);
    });

    it('exposes error state when loading fails and recovers on reload', async () => {
        const { store, incomeRepo } = await setup();

        incomeRepo.failNextLoadWith = new Error('Błąd bazy');
        await store.reload();

        expect(store.state()).toEqual({ status: 'error', message: 'Błąd bazy' });

        await store.reload();
        expect(store.state()).toEqual({ status: 'success' });
    });
});
