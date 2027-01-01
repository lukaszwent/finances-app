export type StorageStatusTone = 'default' | 'ok' | 'warn';

export interface StorageStatusViewModel {
    icon: string;
    label: string;
    tone: StorageStatusTone;
    retryable: boolean;
}
