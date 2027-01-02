import { Nullable } from '../../util-types/nullability.types';

const MIN_DAY = 1;
const MAX_DAY = 31;
const DAY_PATTERN = /^\d+$/;

export interface DayOfMonthValidationError {
    kind: 'invalidDay';
    message: string;
}

export function dayOfMonthRange(
    messages: {
        format?: string;
        range?: string;
    } = {},
): ({ value }: { value: () => string }) => Nullable<DayOfMonthValidationError> {
    const formatMsg = messages.format ?? 'Podaj liczbę całkowitą od 1 do 31.';
    const rangeMsg = messages.range ?? 'Dzień musi mieścić się w zakresie 1–31.';

    return ({ value }: { value: () => string }) => {
        const raw = value();

        if (raw.length === 0) {
            return null;
        }

        const trimmed = raw.trim();

        if (!DAY_PATTERN.test(trimmed)) {
            return { kind: 'invalidDay', message: formatMsg };
        }

        const day = Number(trimmed);

        if (day < MIN_DAY || day > MAX_DAY) {
            return { kind: 'invalidDay', message: rangeMsg };
        }

        return null;
    };
}
