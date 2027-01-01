import { RunObligationMutationOptions } from '../obligations-feature.types';

export async function runObligationMutation({
    action,
    successMessage,
    snackBar,
    saving,
}: RunObligationMutationOptions): Promise<boolean> {
    saving.set(true);

    try {
        await action();
        snackBar.open(successMessage, 'OK', { duration: 3000 });

        return true;
    } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'Wystąpił błąd podczas zapisu.';

        snackBar.open(message, 'Zamknij', { duration: 5000 });

        return false;
    } finally {
        saving.set(false);
    }
}
