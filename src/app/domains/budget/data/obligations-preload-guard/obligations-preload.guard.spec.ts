import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { ObligationsStore } from '../obligations/obligations.store';
import { obligationsPreloadGuard } from './obligations-preload.guard';

describe('obligationsPreloadGuard', () => {
    it('triggers ObligationsStore.ensureLoaded and allows route activation', () => {
        const ensureLoadedSpy = vi.fn().mockResolvedValue(undefined);

        TestBed.configureTestingModule({
            providers: [{ provide: ObligationsStore, useValue: { ensureLoaded: ensureLoadedSpy } }],
        });

        const result = TestBed.runInInjectionContext(() => obligationsPreloadGuard());

        expect(result).toBe(true);
        expect(ensureLoadedSpy).toHaveBeenCalledOnce();
    });
});
