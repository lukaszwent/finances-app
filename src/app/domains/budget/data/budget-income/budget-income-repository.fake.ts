import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable, Optional } from '@finances-app/shared/util-types/nullability.types';
import { BudgetIncomeRepository } from '../budget-income.repository';
import { MonthlyIncome } from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';

export class FakeBudgetIncomeRepository extends BudgetIncomeRepository {
    public incomes: MonthlyIncome[] = [];
    public settings: MonthlySettings[] = [];
    public failNextLoadWith: Nullable<Error> = null;

    public async getIncomesByMonth(yearMonth: YearMonth): Promise<MonthlyIncome[]> {
        if (this.failNextLoadWith) {
            const error = this.failNextLoadWith;

            this.failNextLoadWith = null;
            throw error;
        }

        return this.incomes
            .filter((item) => item.yearMonth === yearMonth && item.deletedAt === null)
            .map((item) => ({ ...item }))
            .sort(
                (a, b) =>
                    a.expectedDayOfMonth - b.expectedDayOfMonth ||
                    a.createdAt - b.createdAt ||
                    a.id.localeCompare(b.id),
            );
    }

    public async saveIncome(income: MonthlyIncome): Promise<void> {
        const index = this.incomes.findIndex((item) => item.id === income.id);

        if (index >= 0) {
            this.incomes[index] = { ...income };
        } else {
            this.incomes.push({ ...income });
        }
    }

    public async saveIncomes(incomes: readonly MonthlyIncome[]): Promise<void> {
        for (const income of incomes) {
            await this.saveIncome(income);
        }
    }

    public async softDeleteIncome(id: string, deletedAt: number): Promise<void> {
        this.incomes = this.incomes.map((item) =>
            item.id === id ? { ...item, deletedAt, updatedAt: deletedAt } : item,
        );
    }

    public async getSettingsByMonth(yearMonth: YearMonth): Promise<Optional<MonthlySettings>> {
        const match = this.settings.find(
            (item) => item.yearMonth === yearMonth && item.deletedAt === null,
        );

        return match ? { ...match } : undefined;
    }

    public async saveSettings(settings: MonthlySettings): Promise<void> {
        const index = this.settings.findIndex(
            (item) => item.id === settings.id || item.yearMonth === settings.yearMonth,
        );

        if (index >= 0) {
            this.settings[index] = { ...settings };
        } else {
            this.settings.push({ ...settings });
        }
    }
}
