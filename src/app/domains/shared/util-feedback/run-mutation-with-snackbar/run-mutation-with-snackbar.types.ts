export interface SnackBarNotifier {
    open(message: string, action?: string, config?: { duration?: number }): unknown;
}

export interface BusyStateWriter {
    set(value: boolean): void;
}

export interface RunMutationWithSnackbarOptions {
    action: () => Promise<unknown>;
    successMessage: string;
    snackBar: SnackBarNotifier;
    saving: BusyStateWriter;
}
