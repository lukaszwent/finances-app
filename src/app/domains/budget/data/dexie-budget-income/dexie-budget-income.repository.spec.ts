import { TestBed } from '@angular/core/testing';
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import Dexie from 'dexie';
import { IDBKeyRange, indexedDB } from 'fake-indexeddb';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { MonthlyIncome } from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';
import { DexieBudgetIncomeRepository } from './dexie-budget-income.repository';

function createIncome(overrides: Partial<MonthlyIncome> = {}): MonthlyIncome {
    return {
        id: 'inc-1',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        yearMonth: '2026-11',
        memberId: 'member-1',
        title: 'Pensja',
        amountCents: 900_000,
        expectedDayOfMonth: 10,
        isRecurringDefault: true,
        receivedAt: null,
        ...overrides,
    };
}

describe('DexieBudgetIncomeRepository', () => {
    let db: Nullable<FinancesDatabase> = null;
    let originalIndexedDb: typeof Dexie.dependencies.indexedDB;
    let originalIdbKeyRange: typeof Dexie.dependencies.IDBKeyRange;

    beforeAll(() => {
        originalIndexedDb = Dexie.dependencies.indexedDB;
        originalIdbKeyRange = Dexie.dependencies.IDBKeyRange;
        Dexie.dependencies.indexedDB = indexedDB;
        Dexie.dependencies.IDBKeyRange = IDBKeyRange;
    });

    afterAll(() => {
        Dexie.dependencies.indexedDB = originalIndexedDb;
        Dexie.dependencies.IDBKeyRange = originalIdbKeyRange;
    });

    afterEach(async () => {
        if (db) {
            await db.delete();
            db = null;
        }
    });

    function setup(): DexieBudgetIncomeRepository {
        TestBed.configureTestingModule({});
        db = TestBed.inject(FinancesDatabase);

        return TestBed.inject(DexieBudgetIncomeRepository);
    }

    it('isolates incomes by month, excludes soft-deleted items, and sorts by payday', async () => {
        const repository = setup();

        await repository.saveIncomes([
            createIncome({
                id: 'nov-bonus',
                yearMonth: '2026-11',
                title: 'Premia',
                expectedDayOfMonth: 25,
                createdAt: 1_001,
            }),
            createIncome({
                id: 'nov-salary',
                yearMonth: '2026-11',
                title: 'Pensja',
                expectedDayOfMonth: 10,
                createdAt: 1_000,
            }),
            createIncome({
                id: 'dec-salary',
                yearMonth: '2026-12',
                title: 'Pensja grudzień',
                amountCents: 950_000,
            }),
        ]);
        await repository.softDeleteIncome('nov-bonus', 2_000);

        const nov = await repository.getIncomesByMonth('2026-11');
        const dec = await repository.getIncomesByMonth('2026-12');

        expect(nov.map((item) => item.id)).toEqual(['nov-salary']);
        expect(dec.map((item) => item.id)).toEqual(['dec-salary']);
    });

    it('persists and updates monthly ratio settings per month', async () => {
        const repository = setup();
        const novSettings: MonthlySettings = {
            id: 'settings-nov',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            yearMonth: '2026-11',
            ratioMode: 'CUSTOM',
            customShareBasisPointsByMemberId: { m1: 5_500, m2: 4_500 },
        };

        await repository.saveSettings(novSettings);

        expect(await repository.getSettingsByMonth('2026-11')).toEqual(novSettings);
        expect(await repository.getSettingsByMonth('2026-12')).toBeUndefined();

        const updated: MonthlySettings = {
            ...novSettings,
            ratioMode: 'BY_INCOME',
            customShareBasisPointsByMemberId: null,
            updatedAt: 2_000,
        };

        await repository.saveSettings(updated);

        expect(await repository.getSettingsByMonth('2026-11')).toEqual(updated);
    });
});
