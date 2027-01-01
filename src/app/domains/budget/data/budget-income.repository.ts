import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MonthlyIncome } from './monthly-income.model';
import { MonthlySettings } from './monthly-settings.model';

export abstract class BudgetIncomeRepository {
    public abstract getIncomesByMonth(yearMonth: YearMonth): Promise<MonthlyIncome[]>;
    public abstract saveIncome(income: MonthlyIncome): Promise<void>;
    public abstract saveIncomes(incomes: readonly MonthlyIncome[]): Promise<void>;
    public abstract softDeleteIncome(id: string, deletedAt: number): Promise<void>;
    public abstract getSettingsByMonth(yearMonth: YearMonth): Promise<MonthlySettings | undefined>;
    public abstract saveSettings(settings: MonthlySettings): Promise<void>;
}
