import { Nullable } from '../util-types/nullability.types';

export interface BaseEntity {
    id: string;
    createdAt: number;
    updatedAt: number;
    deletedAt: Nullable<number>;
}
