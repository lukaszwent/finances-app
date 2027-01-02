import { signal } from '@angular/core';
import { describe, expect, it, vi } from 'vitest';
import { runMutationWithSnackbar } from './run-mutation-with-snackbar';

describe('runMutationWithSnackbar', () => {
    it('shows success feedback, resets saving flag, and returns true when action succeeds', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };

        const result = await runMutationWithSnackbar({
            action: async () => undefined,
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(true);
        expect(saving()).toBe(false);
        expect(snackBar.open).toHaveBeenCalledWith('Zapisano.', 'OK', { duration: 3_000 });
    });

    it('shows error message, resets saving flag, and returns false when action throws Error', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };

        const result = await runMutationWithSnackbar({
            action: async () => {
                throw new Error('Brak uprawnień.');
            },
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(false);
        expect(saving()).toBe(false);
        expect(snackBar.open).toHaveBeenCalledWith('Brak uprawnień.', 'Zamknij', {
            duration: 5_000,
        });
    });

    it('shows fallback error message when action throws a non-Error value', async () => {
        const saving = signal(false);
        const snackBar = { open: vi.fn() };

        const result = await runMutationWithSnackbar({
            action: async () => {
                throw 'unexpected';
            },
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(false);
        expect(saving()).toBe(false);
        expect(snackBar.open).toHaveBeenCalledWith('Wystąpił błąd podczas zapisu.', 'Zamknij', {
            duration: 5_000,
        });
    });
});
