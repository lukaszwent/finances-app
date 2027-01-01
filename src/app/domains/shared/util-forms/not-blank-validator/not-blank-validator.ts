export interface BlankValidationError {
    kind: 'blank';
    message: string;
}

export function notBlank(
    message: string,
): ({ value }: { value: () => string }) => BlankValidationError | null {
    return ({ value }: { value: () => string }) =>
        value().trim().length === 0 ? { kind: 'blank', message } : null;
}
