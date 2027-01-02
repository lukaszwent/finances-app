import { maxLength, required, SchemaPathTree, validate } from '@angular/forms/signals';
import { dayOfMonthRange } from '@finances-app/shared/util-forms/day-of-month-validator/day-of-month-validator';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { nonNegativePlnAmount } from '@finances-app/shared/util-forms/pln-amount-validator/pln-amount-validator';
import { ObligationFormModel } from '../obligation-form.types';

const MAX_NAME_LENGTH = 60;

export function applyObligationFormValidation(path: SchemaPathTree<ObligationFormModel>): void {
    required(path.name, { message: 'Nazwa jest wymagana.' });
    validate(path.name, notBlank('Nazwa jest wymagana.'));
    maxLength(path.name, MAX_NAME_LENGTH, { message: 'Maksymalnie 60 znaków.' });
    required(path.categoryId, { message: 'Wybierz kategorię.' });
    required(path.paymentDestinationId, { message: 'Wybierz miejsce płatności.' });
    required(path.amountPln, { message: 'Podaj poprawną kwotę (np. 350,00).' });
    validate(
        path.amountPln,
        nonNegativePlnAmount({
            required: 'Podaj poprawną kwotę (np. 350,00).',
            negative: 'Podaj poprawną kwotę (np. 350,00).',
            invalid: 'Podaj poprawną kwotę (np. 350,00).',
        }),
    );
    required(path.dueDayOfMonth, { message: 'Podaj dzień od 1 do 31.' });
    validate(
        path.dueDayOfMonth,
        dayOfMonthRange({
            format: 'Podaj dzień od 1 do 31.',
            range: 'Podaj dzień od 1 do 31.',
        }),
    );
    validate(path.pinnedMemberId, ({ value, valueOf }) => {
        const isForcedJoint =
            valueOf(path.kind) === 'JOINT_POOL' ||
            (valueOf(path.kind) === 'VARIABLE_BILL' &&
                valueOf(path.variableStrategy) === 'MONTHLY_RESERVE');

        if (
            !isForcedJoint &&
            valueOf(path.payerAssignmentMode) === 'PINNED_MEMBER' &&
            value().trim().length === 0
        ) {
            return { kind: 'requiredMember', message: 'Wybierz domownika.' };
        }

        return null;
    });
}
