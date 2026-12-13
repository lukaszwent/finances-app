import { BaseEntity } from '../base-entity.model';

export function createEntityMeta(now: number = Date.now()): BaseEntity {
    return {
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
    };
}
