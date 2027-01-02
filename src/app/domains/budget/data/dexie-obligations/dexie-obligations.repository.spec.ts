import { TestBed } from '@angular/core/testing';
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import Dexie from 'dexie';
import { IDBKeyRange, indexedDB } from 'fake-indexeddb';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { MonthlyObligation } from '../monthly-obligation.model';
import { ObligationTemplate } from '../obligation-template.model';
import { DexieObligationsRepository } from './dexie-obligations.repository';

function createTemplate(overrides: Partial<ObligationTemplate> = {}): ObligationTemplate {
    return {
        id: 'tpl-1',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        name: 'Czynsz',
        categoryId: 'cat-housing',
        kind: 'FIXED_BILL',
        defaultAmountCents: 90_000,
        dueDayOfMonth: 10,
        paymentDestinationId: 'dest-hoa',
        payerAssignmentMode: 'AUTO_OPTIMAL',
        pinnedMemberId: null,
        billingCycle: 'MONTHLY',
        variableStrategy: 'NONE',
        isActive: true,
        activeFromMonth: '2026-01',
        ...overrides,
    };
}

function createMonthlyObligation(overrides: Partial<MonthlyObligation> = {}): MonthlyObligation {
    return {
        id: 'obl-1',
        createdAt: 1_000,
        updatedAt: 1_000,
        deletedAt: null,
        yearMonth: '2026-04',
        templateId: 'tpl-1',
        name: 'Czynsz',
        categoryId: 'cat-housing',
        kind: 'FIXED_BILL',
        dueDate: '2026-04-10',
        paymentDestinationId: 'dest-hoa',
        plannedAmountCents: 90_000,
        actualAmountCents: 90_000,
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

describe('DexieObligationsRepository', () => {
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

    function setup(): DexieObligationsRepository {
        TestBed.configureTestingModule({});
        db = TestBed.inject(FinancesDatabase);

        return TestBed.inject(DexieObligationsRepository);
    }

    afterEach(async () => {
        if (db) {
            await db.delete();
            db = null;
        }
    });

    it('persists templates, sorts them by due day and name, and filters soft-deleted or inactive rows', async () => {
        const repository = setup();

        await repository.saveTemplate(
            createTemplate({ id: 'tpl-b', name: 'Internet', dueDayOfMonth: 20 }),
        );
        await repository.saveTemplate(
            createTemplate({ id: 'tpl-a', name: 'Czynsz', dueDayOfMonth: 10 }),
        );
        await repository.saveTemplate(
            createTemplate({ id: 'tpl-inactive', name: 'Stary', isActive: false }),
        );
        await repository.saveTemplate(createTemplate({ id: 'tpl-del', name: 'Do usunięcia' }));
        await repository.softDeleteTemplate('tpl-del', 2_000);

        const active = await repository.getActiveTemplates();

        expect(active.map((item) => item.id)).toEqual(['tpl-a', 'tpl-b']);
    });

    it('isolates monthly obligations by yearMonth and excludes soft-deleted items', async () => {
        const repository = setup();

        await repository.saveMonthlyObligations([
            createMonthlyObligation({ id: 'm-apr-2', yearMonth: '2026-04', dueDate: '2026-04-20' }),
            createMonthlyObligation({ id: 'm-apr-1', yearMonth: '2026-04', dueDate: '2026-04-05' }),
            createMonthlyObligation({ id: 'm-may-1', yearMonth: '2026-05', dueDate: '2026-05-05' }),
            createMonthlyObligation({ id: 'm-apr-del', yearMonth: '2026-04' }),
        ]);
        await repository.softDeleteMonthlyObligation('m-apr-del', 2_500);

        const april = await repository.getMonthlyObligations('2026-04');
        const may = await repository.getMonthlyObligations('2026-05');

        expect(april.map((item) => item.id)).toEqual(['m-apr-1', 'm-apr-2']);
        expect(may.map((item) => item.id)).toEqual(['m-may-1']);
    });

    it('returns confirmed history sorted descending before the target month and limited to requested count', async () => {
        const repository = setup();

        await repository.saveMonthlyObligations([
            createMonthlyObligation({ id: 'h-1', templateId: 'tpl-e', yearMonth: '2025-12' }),
            createMonthlyObligation({ id: 'h-2', templateId: 'tpl-e', yearMonth: '2026-01' }),
            createMonthlyObligation({ id: 'h-3', templateId: 'tpl-e', yearMonth: '2026-02' }),
            createMonthlyObligation({ id: 'h-4', templateId: 'tpl-e', yearMonth: '2026-03' }),
            createMonthlyObligation({
                id: 'h-est',
                templateId: 'tpl-e',
                yearMonth: '2026-03',
                amountStatus: 'ESTIMATED',
            }),
            createMonthlyObligation({ id: 'h-future', templateId: 'tpl-e', yearMonth: '2026-04' }),
            createMonthlyObligation({
                id: 'h-del',
                templateId: 'tpl-e',
                yearMonth: '2026-03',
                deletedAt: 3_000,
            }),
            createMonthlyObligation({ id: 'h-other', templateId: 'tpl-x', yearMonth: '2026-03' }),
        ]);

        const history = await repository.getConfirmedHistoryByTemplate('tpl-e', '2026-04', 3);

        expect(history.map((item) => item.id)).toEqual(['h-4', 'h-3', 'h-2']);
    });
});
