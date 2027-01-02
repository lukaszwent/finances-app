import { computed, inject, InjectionToken, Service, signal } from '@angular/core';
import { Nullable } from '../../util-types/nullability.types';
import { StorageManagerLike, StoragePersistenceState } from '../storage-persistence.model';

export const STORAGE_MANAGER = new InjectionToken<Nullable<StorageManagerLike>>('STORAGE_MANAGER', {
    providedIn: 'root',
    factory: () => globalThis.navigator?.storage ?? null,
});

@Service()
export class StoragePersistenceService {
    private readonly storageManager = inject(STORAGE_MANAGER);
    private readonly _state = signal<StoragePersistenceState>({ status: 'idle' });

    public readonly state = this._state.asReadonly();
    public readonly isPersisted = computed(() => this.isStoragePersisted());

    public async requestPersistence(): Promise<boolean> {
        if (!this.storageManager || typeof this.storageManager.persist !== 'function') {
            this._state.set({ status: 'success', persisted: false, supported: false });

            return false;
        }

        this._state.set({ status: 'loading' });

        try {
            const alreadyPersisted =
                typeof this.storageManager.persisted === 'function'
                    ? await this.storageManager.persisted()
                    : false;
            const persisted = alreadyPersisted || (await this.storageManager.persist());

            this._state.set({ status: 'success', persisted, supported: true });

            return persisted;
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : 'Unknown storage persistence error';

            this._state.set({ status: 'error', message });

            return false;
        }
    }

    private isStoragePersisted(): boolean {
        const current = this._state();

        return current.status === 'success' && current.persisted;
    }
}
