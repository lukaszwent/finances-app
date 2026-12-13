import { BaseEntity } from './base-entity.model';

export abstract class BaseRepository<T extends BaseEntity> {
    abstract getAll(): Promise<T[]>;
    abstract getById(id: string): Promise<T | undefined>;
    abstract save(entity: T): Promise<void>;
    abstract softDelete(id: string, deletedAt?: number): Promise<void>;
}
