import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { MonthlyObligation } from './monthly-obligation.model';
import { ObligationTemplate } from './obligation-template.model';

export abstract class ObligationsRepository {
    public abstract getActiveTemplates(): Promise<ObligationTemplate[]>;
    public abstract saveTemplate(template: ObligationTemplate): Promise<void>;
    public abstract softDeleteTemplate(id: string, deletedAt: number): Promise<void>;
    public abstract getMonthlyObligations(yearMonth: YearMonth): Promise<MonthlyObligation[]>;
    public abstract getConfirmedHistoryByTemplate(
        templateId: string,
        beforeMonth: YearMonth,
        limit: number,
    ): Promise<MonthlyObligation[]>;
    public abstract saveMonthlyObligation(obligation: MonthlyObligation): Promise<void>;
    public abstract saveMonthlyObligations(
        obligations: readonly MonthlyObligation[],
    ): Promise<void>;
    public abstract softDeleteMonthlyObligation(id: string, deletedAt: number): Promise<void>;
}
