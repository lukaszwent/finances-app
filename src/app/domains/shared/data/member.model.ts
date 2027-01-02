import { Nullable } from '../util-types/nullability.types';
import { BaseEntity } from './base-entity.model';

export const MIN_HOUSEHOLD_MEMBERS = 2;

export type MemberRoleOrder = number;

export interface Member extends BaseEntity {
    name: string;
    colorHex: string;
    roleOrder: MemberRoleOrder;
    defaultPersonalAccountId: Nullable<string>;
}

export interface MemberColorOption {
    hex: string;
    label: string;
}

export interface UpdateMemberInput {
    id: string;
    name: string;
    colorHex: string;
    defaultPersonalAccountId?: Nullable<string>;
}

export const MEMBER_COLOR_PALETTE: readonly MemberColorOption[] = [
    { hex: '#1565C0', label: 'Niebieski' },
    { hex: '#AD1457', label: 'Malinowy' },
    { hex: '#2E7D32', label: 'Zielony' },
    { hex: '#6A1B9A', label: 'Fioletowy' },
    { hex: '#C62828', label: 'Czerwony' },
    { hex: '#00695C', label: 'Morski' },
    { hex: '#BF360C', label: 'Rdzawy' },
    { hex: '#37474F', label: 'Grafitowy' },
];
