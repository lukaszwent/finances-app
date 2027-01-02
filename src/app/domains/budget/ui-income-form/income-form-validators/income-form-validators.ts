import { maxLength, required, SchemaPathTree, validate } from '@angular/forms/signals';
import { dayOfMonthRange } from '@finances-app/shared/util-forms/day-of-month-validator/day-of-month-validator';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { nonNegativePlnAmount } from '@finances-app/shared/util-forms/pln-amount-validator/pln-amount-validator';
import { IncomeFormModel } from '../income-form.types';

const MAX_TITLE_LENGTH = 60;

export function applyIncomeFormValidation(path: SchemaPathTree<IncomeFormModel>): void {
    required(path.title, { message: 'Nazwa jest wymagana.' });
    validate(path.title, notBlank('Nazwa jest wymagana.'));
    maxLength(path.title, MAX_TITLE_LENGTH, { message: 'Maksymalnie 60 znaków.' });

    required(path.amountPln, { message: 'Kwota jest wymagana.' });
    validate(
        path.amountPln,
        nonNegativePlnAmount({
            invalid: 'Podaj poprawną kwotę (np. 9000 lub 9000,50).',
        }),
    );

    required(path.expectedDayOfMonth, { message: 'Dzień wypłaty jest wymagany.' });
    validate(path.expectedDayOfMonth, dayOfMonthRange());
}
