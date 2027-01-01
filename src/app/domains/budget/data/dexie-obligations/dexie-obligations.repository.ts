import { inject, Service } from '@angular/core';
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MonthlyObligation } from '../monthly-obligation.model';
import { ObligationTemplate } from '../obligation-template.model';
import { ObligationsRepository } from '../obligations.repository';

@Service()
export class DexieObligationsRepository extends ObligationsRepository {
    private readonly db = inject(FinancesDatabase);
    private readonly templatesTable = this.db.table<ObligationTemplate, string>(
        'obligationTemplates',
    );
    private readonly monthlyTable = this.db.table<MonthlyObligation, string>('monthlyObligations');

    public async getActiveTemplates(): Promise<ObligationTemplate[]> {
        const rows = await this.templatesTable.toArray();

        return rows
            .filter((item) => item.deletedAt === null && item.isActive)
            .sort(
                (a, b) =>
                    a.dueDayOfMonth - b.dueDayOfMonth || a.name.localeCompare(b.name, 'pl-PL'),
            );
    }

    public async saveTemplate(template: ObligationTemplate): Promise<void> {
        await this.templatesTable.put(template);
    }

    public async softDeleteTemplate(id: string, deletedAt: number): Promise<void> {
        await this.templatesTable.update(id, {
            deletedAt,
            updatedAt: deletedAt,
        });
    }

    public async getMonthlyObligations(yearMonth: YearMonth): Promise<MonthlyObligation[]> {
        const rows = await this.monthlyTable.where('yearMonth').equals(yearMonth).toArray();

        return rows
            .filter((item) => item.deletedAt === null)
            .sort(
                (a, b) =>
                    a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name, 'pl-PL'),
            );
    }

    public async getConfirmedHistoryByTemplate(
        templateId: string,
        beforeMonth: YearMonth,
        limit: number,
    ): Promise<MonthlyObligation[]> {
        const rows = await this.monthlyTable.where('templateId').equals(templateId).toArray();

        return rows
            .filter(
                (item) =>
                    item.deletedAt === null &&
                    item.amountStatus === 'CONFIRMED' &&
                    item.yearMonth < beforeMonth,
            )
            .sort((a, b) => b.yearMonth.localeCompare(a.yearMonth))
            .slice(0, Math.max(0, limit));
    }

    public async saveMonthlyObligation(obligation: MonthlyObligation): Promise<void> {
        await this.monthlyTable.put(obligation);
    }

    public async saveMonthlyObligations(obligations: readonly MonthlyObligation[]): Promise<void> {
        if (obligations.length === 0) {
            return;
        }

        await this.monthlyTable.bulkPut([...obligations]);
    }

    public async softDeleteMonthlyObligation(id: string, deletedAt: number): Promise<void> {
        await this.monthlyTable.update(id, {
            deletedAt,
            updatedAt: deletedAt,
        });
    }
}
