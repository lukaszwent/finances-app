import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { RatioMode } from '../util-ratio/ratio.types';

export interface MonthlySettings extends BaseEntity {
    yearMonth: YearMonth;
    ratioMode: RatioMode;
    customShareBpsMember1: number | null;
}
