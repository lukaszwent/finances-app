import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MonthlyIncome } from '../data/monthly-income.model';

export interface IncomeDialogData {
    income: MonthlyIncome | null;
    memberId: string;
    memberName: string;
    yearMonth: YearMonth;
}
