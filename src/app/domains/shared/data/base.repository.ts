import { Optional } from '../util-types/nullability.types';
import { BaseEntity } from './base-entity.model';

export abstract class BaseRepository<T extends BaseEntity> {
    public abstract getAll(): Promise<T[]>;
    public abstract getById(id: string): Promise<Optional<T>>;
    public abstract save(entity: T): Promise<void>;
    public abstract softDelete(id: string, deletedAt?: number): Promise<void>;
}
