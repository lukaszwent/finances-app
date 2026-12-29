import { describe, expect, it } from 'vitest';
import { BaseEntity } from '../base-entity.model';
import { createEntityMeta } from './create-entity-meta';

describe('createEntityMeta', () => {
    it('creates valid local-first metadata with UUID, matching timestamps, and null deletedAt', () => {
        const now: number = 1765647256000;
        const meta: BaseEntity = createEntityMeta(now);

        expect(meta.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
        expect(meta.createdAt).toBe(now);
        expect(meta.updatedAt).toBe(now);
        expect(meta.deletedAt).toBeNull();
    });

    it('generates distinct ids on consecutive calls', () => {
        const first: BaseEntity = createEntityMeta(1000);
        const second: BaseEntity = createEntityMeta(1000);

        expect(first.id).not.toBe(second.id);
    });
});
