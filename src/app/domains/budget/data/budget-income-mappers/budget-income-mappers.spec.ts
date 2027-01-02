import { describe, expect, it } from 'vitest';
import { MonthlyIncome } from '../monthly-income.model';
import {
    toCopiedRecurringIncomes,
    toMonthlyIncomeEntity,
    toMonthlySettingsEntity,
} from './budget-income-mappers';

describe('budget-income-mappers', () => {
    it('creates a new trimmed MonthlyIncome entity and updates an existing one preserving createdAt', () => {
        const created = toMonthlyIncomeEntity(
            {
                yearMonth: '2026-11',
                memberId: 'm1',
                title: '  Pensja  ',
                amountCents: 900_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
            },
            undefined,
            1_000,
        );

        expect(created.title).toBe('Pensja');
        expect(created.receivedAt).toBeNull();
        expect(created.createdAt).toBe(1_000);

        const updated = toMonthlyIncomeEntity(
            {
                id: created.id,
                yearMonth: '2026-11',
                memberId: 'm1',
                title: 'Pensja + premia',
                amountCents: 950_000,
                expectedDayOfMonth: 12,
                isRecurringDefault: false,
            },
            { ...created, receivedAt: '2026-11-10' },
            2_000,
        );

        expect(updated.id).toBe(created.id);
        expect(updated.createdAt).toBe(1_000);
        expect(updated.updatedAt).toBe(2_000);
        expect(updated.receivedAt).toBe('2026-11-10');
    });

    it('rejects blank title, negative cents, or invalid day of month', () => {
        expect(() =>
            toMonthlyIncomeEntity(
                {
                    yearMonth: '2026-11',
                    memberId: 'm1',
                    title: '   ',
                    amountCents: 100,
                    expectedDayOfMonth: 10,
                    isRecurringDefault: true,
                },
                undefined,
                1_000,
            ),
        ).toThrow();
        expect(() =>
            toMonthlyIncomeEntity(
                {
                    yearMonth: '2026-11',
                    memberId: 'm1',
                    title: 'Pensja',
                    amountCents: -1,
                    expectedDayOfMonth: 10,
                    isRecurringDefault: true,
                },
                undefined,
                1_000,
            ),
        ).toThrow();
        expect(() =>
            toMonthlyIncomeEntity(
                {
                    yearMonth: '2026-11',
                    memberId: 'm1',
                    title: 'Pensja',
                    amountCents: 100,
                    expectedDayOfMonth: 32,
                    isRecurringDefault: true,
                },
                undefined,
                1_000,
            ),
        ).toThrow();
    });

    it('copies only recurring incomes with fresh ids and null receivedAt', () => {
        const previous: MonthlyIncome[] = [
            {
                id: 'old-1',
                createdAt: 1,
                updatedAt: 1,
                deletedAt: null,
                yearMonth: '2026-10',
                memberId: 'm1',
                title: 'Pensja',
                amountCents: 800_000,
                expectedDayOfMonth: 10,
                isRecurringDefault: true,
                receivedAt: '2026-10-10',
            },
            {
                id: 'old-2',
                createdAt: 2,
                updatedAt: 2,
                deletedAt: null,
                yearMonth: '2026-10',
                memberId: 'm1',
                title: 'Premia',
                amountCents: 100_000,
                expectedDayOfMonth: 25,
                isRecurringDefault: false,
                receivedAt: '2026-10-25',
            },
        ];

        const copied = toCopiedRecurringIncomes(previous, '2026-11', 5_000);

        expect(copied).toHaveLength(1);
        expect(copied[0].id).not.toBe('old-1');
        expect(copied[0].yearMonth).toBe('2026-11');
        expect(copied[0].receivedAt).toBeNull();
    });

    it('normalizes custom basis points for any number of members and clears them in BY_INCOME mode', () => {
        const custom = toMonthlySettingsEntity({
            yearMonth: '2026-11',
            mode: 'CUSTOM',
            memberIds: ['m1', 'm2', 'm3'],
            requestedCustomShares: { m1: 50, m2: 30, m3: 20 },
            existing: null,
            now: 1_000,
        });

        expect(custom.customShareBasisPointsByMemberId).toEqual({
            m1: 5_000,
            m2: 3_000,
            m3: 2_000,
        });

        const byIncome = toMonthlySettingsEntity({
            yearMonth: '2026-11',
            mode: 'BY_INCOME',
            memberIds: ['m1', 'm2', 'm3'],
            requestedCustomShares: undefined,
            existing: custom,
            now: 2_000,
        });

        expect(byIncome.customShareBasisPointsByMemberId).toBeNull();
        expect(byIncome.id).toBe(custom.id);
    });
});
