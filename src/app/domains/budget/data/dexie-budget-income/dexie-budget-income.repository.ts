import { inject, Service } from '@angular/core';
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Optional } from '@finances-app/shared/util-types/nullability.types';
import { Table } from 'dexie';
import { BudgetIncomeRepository } from '../budget-income.repository';
import { MonthlyIncome } from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';

@Service()
export class DexieBudgetIncomeRepository extends BudgetIncomeRepository {
    private readonly db = inject(FinancesDatabase);

    private get incomesTable(): Table<MonthlyIncome, string> {
        return this.db.table<MonthlyIncome, string>('monthlyIncomes');
    }

    private get settingsTable(): Table<MonthlySettings, string> {
        return this.db.table<MonthlySettings, string>('monthlySettings');
    }

    public async getIncomesByMonth(yearMonth: YearMonth): Promise<MonthlyIncome[]> {
        const rows = await this.incomesTable
            .where('yearMonth')
            .equals(yearMonth)
            .and((row) => row.deletedAt === null)
            .toArray();

        return rows.sort(
            (a, b) =>
                a.expectedDayOfMonth - b.expectedDayOfMonth ||
                a.createdAt - b.createdAt ||
                a.id.localeCompare(b.id),
        );
    }

    public async saveIncome(income: MonthlyIncome): Promise<void> {
        await this.incomesTable.put(income);
    }

    public async saveIncomes(incomes: readonly MonthlyIncome[]): Promise<void> {
        if (incomes.length === 0) {
            return;
        }

        await this.incomesTable.bulkPut([...incomes]);
    }

    public async softDeleteIncome(id: string, deletedAt: number): Promise<void> {
        await this.incomesTable.update(id, {
            deletedAt,
            updatedAt: deletedAt,
        });
    }

    public async getSettingsByMonth(yearMonth: YearMonth): Promise<Optional<MonthlySettings>> {
        return this.settingsTable
            .where('yearMonth')
            .equals(yearMonth)
            .and((row) => row.deletedAt === null)
            .first();
    }

    public async saveSettings(settings: MonthlySettings): Promise<void> {
        await this.settingsTable.put(settings);
    }
}
