import { describe, expect, it } from 'vitest';
import { FINANCES_DB_NAME, FinancesDatabase } from './finances.db';

describe('FinancesDatabase', () => {
    it('configures the finances-app-db database name and all 9 v1 tables with expected indexes', () => {
        const db = new FinancesDatabase();

        expect(db.name).toBe(FINANCES_DB_NAME);
        expect(db.name).toBe('finances-app-db');
        expect(db.verno).toBe(1);

        const tableNames = db.tables.map((table) => table.name).sort();

        expect(tableNames).toEqual([
            'categories',
            'members',
            'monthlyIncomes',
            'monthlyObligations',
            'monthlySettings',
            'obligationTemplates',
            'paymentDestinations',
            'settlements',
            'sharedExpenses',
        ]);

        expect(db.table('members').schema.primKey.src).toBe('id');
        expect(db.table('members').schema.indexes.map((index) => index.src)).toEqual([
            'roleOrder',
            'updatedAt',
        ]);

        expect(db.table('monthlyIncomes').schema.indexes.map((index) => index.src)).toEqual([
            'yearMonth',
            '[yearMonth+memberId]',
            'updatedAt',
        ]);

        expect(db.table('monthlySettings').schema.indexes.map((index) => index.src)).toEqual([
            '&yearMonth',
            'updatedAt',
        ]);

        expect(db.table('monthlyObligations').schema.indexes.map((index) => index.src)).toEqual([
            'yearMonth',
            'templateId',
            'paymentStatus',
            'dueDate',
            'updatedAt',
        ]);

        expect(db.table('sharedExpenses').schema.indexes.map((index) => index.src)).toEqual([
            'yearMonth',
            'date',
            'categoryId',
            'paidByMemberId',
            'updatedAt',
        ]);

        expect(db.table('settlements').schema.indexes.map((index) => index.src)).toEqual([
            'yearMonth',
            'date',
            'fromMemberId',
            'toMemberId',
            'updatedAt',
        ]);
    });
});
