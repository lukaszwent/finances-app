import { RunMutationWithSnackbarOptions } from './run-mutation-with-snackbar.types';

const SUCCESS_DURATION_MS = 3_000;
const ERROR_DURATION_MS = 5_000;

export async function runMutationWithSnackbar({
    action,
    successMessage,
    snackBar,
    saving,
}: RunMutationWithSnackbarOptions): Promise<boolean> {
    saving.set(true);

    try {
        await action();
        snackBar.open(successMessage, 'OK', { duration: SUCCESS_DURATION_MS });

        return true;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Wystąpił błąd podczas zapisu.';

        snackBar.open(message, 'Zamknij', { duration: ERROR_DURATION_MS });

        return false;
    } finally {
        saving.set(false);
    }
}
