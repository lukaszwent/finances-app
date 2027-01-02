import { createEntityMeta } from '@finances-app/shared/data/create-entity-meta/create-entity-meta';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Maybe, Nullable, Optional } from '@finances-app/shared/util-types/nullability.types';
import { normalizeCustomShareBasisPoints } from '../../util-ratio/normalize-custom-shares/normalize-custom-shares';
import { CustomShareBasisPointsMap, RatioMode } from '../../util-ratio/ratio.types';
import { MonthlyIncome, SaveMonthlyIncomeInput } from '../monthly-income.model';
import { MonthlySettings } from '../monthly-settings.model';

const MIN_DAY_OF_MONTH = 1;
const MAX_DAY_OF_MONTH = 31;

export function toMonthlyIncomeEntity(
    input: SaveMonthlyIncomeInput,
    existing: Optional<MonthlyIncome>,
    now: number,
): MonthlyIncome {
    const title = requireNonEmpty(input.title, 'Podaj nazwę źródła dochodu.');
    const memberId = requireNonEmpty(input.memberId, 'Wybierz domownika.');

    assertValidAmountCents(input.amountCents);
    assertValidDayOfMonth(input.expectedDayOfMonth);

    if (existing) {
        return {
            ...existing,
            yearMonth: input.yearMonth,
            memberId,
            title,
            amountCents: input.amountCents,
            expectedDayOfMonth: input.expectedDayOfMonth,
            isRecurringDefault: input.isRecurringDefault,
            receivedAt: input.receivedAt !== undefined ? input.receivedAt : existing.receivedAt,
            updatedAt: now,
        };
    }

    return {
        ...createEntityMeta(now),
        yearMonth: input.yearMonth,
        memberId,
        title,
        amountCents: input.amountCents,
        expectedDayOfMonth: input.expectedDayOfMonth,
        isRecurringDefault: input.isRecurringDefault,
        receivedAt: input.receivedAt ?? null,
    };
}

export function toCopiedRecurringIncomes(
    previousIncomes: readonly MonthlyIncome[],
    targetMonth: YearMonth,
    now: number,
): MonthlyIncome[] {
    return previousIncomes
        .filter((item) => item.isRecurringDefault)
        .map((item) => ({
            ...createEntityMeta(now),
            yearMonth: targetMonth,
            memberId: item.memberId,
            title: item.title,
            amountCents: item.amountCents,
            expectedDayOfMonth: item.expectedDayOfMonth,
            isRecurringDefault: true,
            receivedAt: null,
        }));
}

export function toMonthlySettingsEntity(params: {
    yearMonth: YearMonth;
    mode: RatioMode;
    memberIds: readonly string[];
    requestedCustomShares: Maybe<CustomShareBasisPointsMap>;
    existing: Nullable<MonthlySettings>;
    now: number;
}): MonthlySettings {
    const customShareBasisPointsByMemberId =
        params.mode === 'CUSTOM'
            ? normalizeCustomShareBasisPoints(
                  params.memberIds,
                  params.requestedCustomShares ??
                      params.existing?.customShareBasisPointsByMemberId ??
                      null,
              )
            : null;

    if (params.existing) {
        return {
            ...params.existing,
            yearMonth: params.yearMonth,
            ratioMode: params.mode,
            customShareBasisPointsByMemberId,
            updatedAt: params.now,
        };
    }

    return {
        ...createEntityMeta(params.now),
        yearMonth: params.yearMonth,
        ratioMode: params.mode,
        customShareBasisPointsByMemberId,
    };
}

function requireNonEmpty(value: string, message: string): string {
    const trimmed = value.trim();

    if (!trimmed) {
        throw new Error(message);
    }

    return trimmed;
}

function assertValidAmountCents(amountCents: number): void {
    if (!Number.isInteger(amountCents) || amountCents < 0) {
        throw new Error('Kwota dochodu musi być nieujemną liczbą całkowitą groszy.');
    }
}

function assertValidDayOfMonth(day: number): void {
    if (!Number.isInteger(day) || day < MIN_DAY_OF_MONTH || day > MAX_DAY_OF_MONTH) {
        throw new Error('Dzień miesiąca musi mieścić się w przedziale 1–31.');
    }
}
