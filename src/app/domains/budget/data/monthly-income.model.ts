import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';

export interface MonthlyIncome extends BaseEntity {
    yearMonth: YearMonth;
    memberId: string;
    title: string;
    amountCents: MoneyCents;
    expectedDayOfMonth: number;
    isRecurringDefault: boolean;
    receivedAt: string | null;
}

export interface SaveMonthlyIncomeInput {
    id?: string;
    yearMonth: YearMonth;
    memberId: string;
    title: string;
    amountCents: MoneyCents;
    expectedDayOfMonth: number;
    isRecurringDefault: boolean;
    receivedAt?: string | null;
}

export type BudgetIncomeState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success' }
    | { status: 'error'; message: string };
