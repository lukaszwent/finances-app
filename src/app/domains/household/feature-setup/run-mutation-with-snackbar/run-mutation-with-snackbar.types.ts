import { WritableSignal } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

export interface RunMutationWithSnackbarOptions {
    readonly action: () => Promise<unknown>;
    readonly successMessage: string;
    readonly snackBar: Pick<MatSnackBar, 'open'>;
    readonly saving: WritableSignal<boolean>;
}
