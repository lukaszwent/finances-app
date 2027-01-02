import { plnToCents } from '../../util-money/pln-to-cents/pln-to-cents';
import { Nullable } from '../../util-types/nullability.types';

export interface PlnAmountValidationError {
    kind: 'requiredAmount' | 'invalidAmount';
    message: string;
}

export function nonNegativePlnAmount(
    messages: {
        required?: string;
        negative?: string;
        invalid?: string;
    } = {},
): ({ value }: { value: () => string }) => Nullable<PlnAmountValidationError> {
    const requiredMsg = messages.required ?? 'Kwota jest wymagana.';
    const negativeMsg = messages.negative ?? 'Kwota nie może być ujemna.';
    const invalidMsg = messages.invalid ?? 'Podaj poprawną kwotę (np. 9000 lub 9000,50).';

    return ({ value }: { value: () => string }) => {
        const raw = value();

        if (raw.length === 0) {
            return null;
        }

        if (raw.trim().length === 0) {
            return { kind: 'requiredAmount', message: requiredMsg };
        }

        try {
            const cents = plnToCents(raw);

            if (!Number.isInteger(cents) || cents < 0) {
                return { kind: 'invalidAmount', message: negativeMsg };
            }

            return null;
        } catch {
            return { kind: 'invalidAmount', message: invalidMsg };
        }
    };
}
