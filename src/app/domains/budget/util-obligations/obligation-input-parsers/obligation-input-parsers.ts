import { MoneyCents } from '@finances-app/shared/util-money/money.types';
import { plnToCents } from '@finances-app/shared/util-money/pln-to-cents/pln-to-cents';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';

const MIN_DUE_DAY = 1;
const MAX_DUE_DAY = 31;

export function parseNonNegativePlnCents(rawValue: string): Nullable<MoneyCents> {
    const trimmed = rawValue.trim();

    if (trimmed.length === 0) {
        return null;
    }

    try {
        const cents = plnToCents(trimmed);

        return cents >= 0 ? cents : null;
    } catch {
        return null;
    }
}

export function parseDueDayOfMonth(rawValue: string): Nullable<number> {
    const trimmed = rawValue.trim();

    if (!/^\d+$/.test(trimmed)) {
        return null;
    }

    const day = Number(trimmed);

    if (!Number.isInteger(day) || day < MIN_DUE_DAY || day > MAX_DUE_DAY) {
        return null;
    }

    return day;
}
