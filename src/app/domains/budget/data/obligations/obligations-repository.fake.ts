import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { MonthlyObligation } from '../monthly-obligation.model';
import { ObligationTemplate } from '../obligation-template.model';
import { ObligationsRepository } from '../obligations.repository';

export class FakeObligationsRepository extends ObligationsRepository {
    public templates: ObligationTemplate[] = [];
    public monthlyObligations: MonthlyObligation[] = [];
    public failNextLoadWith: Nullable<Error> = null;
    public failNextSaveWith: Nullable<Error> = null;
    public getActiveTemplatesCalls = 0;

    public async getActiveTemplates(): Promise<ObligationTemplate[]> {
        this.getActiveTemplatesCalls += 1;

        if (this.failNextLoadWith) {
            const error = this.failNextLoadWith;

            this.failNextLoadWith = null;
            throw error;
        }

        return this.templates
            .filter((item) => item.deletedAt === null && item.isActive)
            .sort(
                (a, b) =>
                    a.dueDayOfMonth - b.dueDayOfMonth || a.name.localeCompare(b.name, 'pl-PL'),
            )
            .map((item) => ({ ...item }));
    }

    public async saveTemplate(template: ObligationTemplate): Promise<void> {
        if (this.failNextSaveWith) {
            const error = this.failNextSaveWith;

            this.failNextSaveWith = null;
            throw error;
        }

        const index = this.templates.findIndex((item) => item.id === template.id);

        if (index >= 0) {
            this.templates[index] = { ...template };
        } else {
            this.templates.push({ ...template });
        }
    }

    public async softDeleteTemplate(id: string, deletedAt: number): Promise<void> {
        this.templates = this.templates.map((item) =>
            item.id === id ? { ...item, deletedAt, updatedAt: deletedAt } : item,
        );
    }

    public async getMonthlyObligations(yearMonth: YearMonth): Promise<MonthlyObligation[]> {
        return this.monthlyObligations
            .filter((item) => item.deletedAt === null && item.yearMonth === yearMonth)
            .sort(
                (a, b) =>
                    a.dueDate.localeCompare(b.dueDate) || a.name.localeCompare(b.name, 'pl-PL'),
            )
            .map((item) => ({ ...item }));
    }

    public async getConfirmedHistoryByTemplate(
        templateId: string,
        beforeMonth: YearMonth,
        limit: number,
    ): Promise<MonthlyObligation[]> {
        return this.monthlyObligations
            .filter(
                (item) =>
                    item.deletedAt === null &&
                    item.templateId === templateId &&
                    item.amountStatus === 'CONFIRMED' &&
                    item.yearMonth < beforeMonth,
            )
            .sort((a, b) => b.yearMonth.localeCompare(a.yearMonth))
            .slice(0, Math.max(0, limit))
            .map((item) => ({ ...item }));
    }

    public async saveMonthlyObligation(obligation: MonthlyObligation): Promise<void> {
        if (this.failNextSaveWith) {
            const error = this.failNextSaveWith;

            this.failNextSaveWith = null;
            throw error;
        }

        const index = this.monthlyObligations.findIndex((item) => item.id === obligation.id);

        if (index >= 0) {
            this.monthlyObligations[index] = { ...obligation };
        } else {
            this.monthlyObligations.push({ ...obligation });
        }
    }

    public async saveMonthlyObligations(obligations: readonly MonthlyObligation[]): Promise<void> {
        for (const obligation of obligations) {
            await this.saveMonthlyObligation(obligation);
        }
    }

    public async softDeleteMonthlyObligation(id: string, deletedAt: number): Promise<void> {
        this.monthlyObligations = this.monthlyObligations.map((item) =>
            item.id === id ? { ...item, deletedAt, updatedAt: deletedAt } : item,
        );
    }
}
