import { Nullable } from '../../util-types/nullability.types';

export interface BlankValidationError {
    kind: 'blank';
    message: string;
}

export function notBlank(
    message: string,
): ({ value }: { value: () => string }) => Nullable<BlankValidationError> {
    return ({ value }: { value: () => string }) =>
        value().trim().length === 0 ? { kind: 'blank', message } : null;
}
