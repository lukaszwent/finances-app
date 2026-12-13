export interface StorageManagerLike {
    persist?: () => Promise<boolean>;
    persisted?: () => Promise<boolean>;
}

export type StoragePersistenceState =
    | { status: 'idle' }
    | { status: 'loading' }
    | { status: 'success'; persisted: boolean; supported: boolean }
    | { status: 'error'; message: string };
