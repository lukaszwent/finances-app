import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { Member } from '@finances-app/shared/data/member.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

export interface MonthlyIncome extends BaseEntity {
    yearMonth: YearMonth;
    memberId: string;
    title: string;
    amountCents: MoneyCents;
    expectedDayOfMonth: number;
    /**
     * Whether this income is treated as a recurring default (e.g. monthly salary)
     * and copied when initializing the next month from the previous month.
     */
    isRecurringDefault: boolean;
    /**
     * Local ISO date (`YYYY-MM-DD`) when the income was confirmed as received,
     * or `null` if it is still pending.
     */
    receivedAt: Nullable<string>;
}

export interface SaveMonthlyIncomeInput {
    id?: string;
    yearMonth: YearMonth;
    memberId: string;
    title: string;
    amountCents: MoneyCents;
    expectedDayOfMonth: number;
    isRecurringDefault: boolean;
    receivedAt?: Nullable<string>;
}

export interface MemberIncomeSummary {
    member: Member;
    incomes: readonly MonthlyIncome[];
    totalCents: MoneyCents;
    shareBasisPoints: number;
    weight: number;
}

export type BudgetIncomeState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success' }
    | { status: 'error'; message: string };
