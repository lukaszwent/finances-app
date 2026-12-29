import { Service } from '@angular/core';
import Dexie, { Table } from 'dexie';
import { BaseEntity } from '../base-entity.model';

export const FINANCES_DB_NAME: string = 'finances-app-db';

@Service()
export class FinancesDatabase extends Dexie {
    public members!: Table<BaseEntity, string>;
    public paymentDestinations!: Table<BaseEntity, string>;
    public categories!: Table<BaseEntity, string>;
    public monthlyIncomes!: Table<BaseEntity, string>;
    public monthlySettings!: Table<BaseEntity, string>;
    public obligationTemplates!: Table<BaseEntity, string>;
    public monthlyObligations!: Table<BaseEntity, string>;
    public sharedExpenses!: Table<BaseEntity, string>;
    public settlements!: Table<BaseEntity, string>;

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
