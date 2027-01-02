import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Nullable } from '../../util-types/nullability.types';
import { StorageManagerLike } from '../storage-persistence.model';
import { STORAGE_MANAGER, StoragePersistenceService } from './storage-persistence.service';

describe('StoragePersistenceService', () => {
    function setup(storageManager: Nullable<StorageManagerLike>): StoragePersistenceService {
        TestBed.configureTestingModule({
            providers: [{ provide: STORAGE_MANAGER, useValue: storageManager }],
        });

        return TestBed.inject(StoragePersistenceService);
    }

    it('starts in idle state with isPersisted set to false', () => {
        const service: StoragePersistenceService = setup({ persist: async () => true });

        expect(service.state()).toEqual({ status: 'idle' });
        expect(service.isPersisted()).toBe(false);
    });

    it('transitions to success(persisted: true) when browser grants persistent storage', async () => {
        const service: StoragePersistenceService = setup({ persist: async () => true });
        const granted: boolean = await service.requestPersistence();

        expect(granted).toBe(true);
        expect(service.state()).toEqual({ status: 'success', persisted: true, supported: true });
        expect(service.isPersisted()).toBe(true);
    });

    it('transitions to success(persisted: false, supported: true) when browser denies persistence', async () => {
        const service: StoragePersistenceService = setup({ persist: async () => false });
        const granted: boolean = await service.requestPersistence();

        expect(granted).toBe(false);
        expect(service.state()).toEqual({ status: 'success', persisted: false, supported: true });
        expect(service.isPersisted()).toBe(false);
    });

    it('reports unsupported when navigator.storage is unavailable', async () => {
        const service: StoragePersistenceService = setup(null);
        const granted: boolean = await service.requestPersistence();

        expect(granted).toBe(false);
        expect(service.state()).toEqual({ status: 'success', persisted: false, supported: false });
        expect(service.isPersisted()).toBe(false);
    });

    it('captures errors in discriminated error state without throwing', async () => {
        const service: StoragePersistenceService = setup({
            persist: async () => {
                throw new Error('Permission API unavailable');
            },
        });
        const granted: boolean = await service.requestPersistence();

        expect(granted).toBe(false);
        expect(service.state()).toEqual({
            status: 'error',
            message: 'Permission API unavailable',
        });
        expect(service.isPersisted()).toBe(false);
    });
});
