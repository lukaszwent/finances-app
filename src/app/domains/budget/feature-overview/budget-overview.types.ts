import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { MonthlyIncome } from '../data/monthly-income.model';

export interface IncomeDialogData {
    income: Nullable<MonthlyIncome>;
    memberId: string;
    memberName: string;
    yearMonth: YearMonth;
}
