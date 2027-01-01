import { signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { runMutationWithSnackbar } from './run-mutation-with-snackbar';

describe('runMutationWithSnackbar', () => {
    it('runs the action, shows success feedback, and clears saving', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };
        const action = vi.fn(async () => undefined);

        const result = await runMutationWithSnackbar({
            action,
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(true);
        expect(action).toHaveBeenCalledOnce();
        expect(snackBar.open).toHaveBeenCalledWith('Zapisano.', 'OK', { duration: 3000 });
        expect(saving()).toBe(false);
    });

    it('shows the error message, returns false, and clears saving when the action fails', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };
        const action = vi.fn(async () => {
            throw new Error('Nie udało się zapisać.');
        });

        const result = await runMutationWithSnackbar({
            action,
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(false);
        expect(snackBar.open).toHaveBeenCalledWith('Nie udało się zapisać.', 'Zamknij', {
            duration: 5000,
        });
        expect(saving()).toBe(false);
    });

    it('uses a generic error message for non-Error failures', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };

        const result = await runMutationWithSnackbar({
            action: async () => {
                throw 'failure';
            },
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(false);
        expect(snackBar.open).toHaveBeenCalledWith('Wystąpił błąd podczas zapisu.', 'Zamknij', {
            duration: 5000,
        });
    });
});
