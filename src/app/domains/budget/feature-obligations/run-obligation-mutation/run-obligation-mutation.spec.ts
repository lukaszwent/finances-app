import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runObligationMutation } from './run-obligation-mutation';

describe('runObligationMutation', () => {
    afterEach(() => {
        TestBed.inject(MatSnackBar).dismiss();
        vi.restoreAllMocks();
    });

    it('shows success snackbar and resets saving flag when action succeeds', async () => {
        const snackBar = TestBed.inject(MatSnackBar);
        const openSpy = vi.spyOn(snackBar, 'open');
        const saving = signal(false);

        const result = await runObligationMutation({
            action: async () => undefined,
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(true);
        expect(saving()).toBe(false);
        expect(openSpy).toHaveBeenCalledWith('Zapisano.', 'OK', { duration: 3000 });
    });

    it('shows error snackbar, returns false, and resets saving flag when action rejects', async () => {
        const snackBar = TestBed.inject(MatSnackBar);
        const openSpy = vi.spyOn(snackBar, 'open');
        const saving = signal(false);

        const result = await runObligationMutation({
            action: async () => {
                throw new Error('Błąd zapisu');
            },
            successMessage: 'Zapisano.',
            snackBar,
            saving,
        });

        expect(result).toBe(false);
        expect(saving()).toBe(false);
        expect(openSpy).toHaveBeenCalledWith('Błąd zapisu', 'Zamknij', { duration: 5000 });
    });
});
