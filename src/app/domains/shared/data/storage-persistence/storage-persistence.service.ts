import {
    computed,
    inject,
    InjectionToken,
    Service,
    Signal,
    signal,
    WritableSignal,
} from '@angular/core';
import { StorageManagerLike, StoragePersistenceState } from '../storage-persistence.model';

export const STORAGE_MANAGER: InjectionToken<StorageManagerLike | null> =
    new InjectionToken<StorageManagerLike | null>('STORAGE_MANAGER', {
        providedIn: 'root',
        factory: () => globalThis.navigator?.storage ?? null,
    });

@Service()
export class StoragePersistenceService {
    private readonly storageManager: StorageManagerLike | null = inject(STORAGE_MANAGER);
    private readonly _state: WritableSignal<StoragePersistenceState> =
        signal<StoragePersistenceState>({ status: 'idle' });

    public readonly state: Signal<StoragePersistenceState> = this._state.asReadonly();
    public readonly isPersisted: Signal<boolean> = computed((): boolean => {
        const current: StoragePersistenceState = this._state();

        return current.status === 'success' && current.persisted;
    });

    public async requestPersistence(): Promise<boolean> {
        if (!this.storageManager || typeof this.storageManager.persist !== 'function') {
            this._state.set({ status: 'success', persisted: false, supported: false });

            return false;
        }

        this._state.set({ status: 'loading' });

        try {
            const alreadyPersisted: boolean =
                typeof this.storageManager.persisted === 'function'
                    ? await this.storageManager.persisted()
                    : false;
            const persisted: boolean = alreadyPersisted || (await this.storageManager.persist());

            this._state.set({ status: 'success', persisted, supported: true });

            return persisted;
        } catch (error: unknown) {
            const message: string =
                error instanceof Error ? error.message : 'Unknown storage persistence error';

            this._state.set({ status: 'error', message });

            return false;
        }
    }
}
