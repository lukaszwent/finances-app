import { Service } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { BaseEntity } from '../base-entity.model';

export const FINANCES_DB_NAME = 'finances-app-db';

@Service()
export class FinancesDatabase extends Dexie {
    members!: Table<BaseEntity, string>;
    paymentDestinations!: Table<BaseEntity, string>;
    categories!: Table<BaseEntity, string>;
    monthlyIncomes!: Table<BaseEntity, string>;
    monthlySettings!: Table<BaseEntity, string>;
    obligationTemplates!: Table<BaseEntity, string>;
    monthlyObligations!: Table<BaseEntity, string>;
    sharedExpenses!: Table<BaseEntity, string>;
    settlements!: Table<BaseEntity, string>;

    constructor() {
        super(FINANCES_DB_NAME);

        this.version(1).stores({
            members: 'id, roleOrder, updatedAt',
            paymentDestinations: 'id, kind, ownerMemberId, updatedAt',
            categories: 'id, isSystem, updatedAt',
            monthlyIncomes: 'id, yearMonth, [yearMonth+memberId], updatedAt',
            monthlySettings: 'id, &yearMonth, updatedAt',
            obligationTemplates: 'id, kind, isActive, updatedAt',
            monthlyObligations: 'id, yearMonth, templateId, paymentStatus, dueDate, updatedAt',
            sharedExpenses: 'id, yearMonth, date, categoryId, paidByMemberId, updatedAt',
            settlements: 'id, yearMonth, date, fromMemberId, toMemberId, updatedAt',
        });
    }
}
