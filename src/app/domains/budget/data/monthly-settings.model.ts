import { BaseEntity } from '@finances-app/shared/data/base-entity.model';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { CustomShareBasisPointsMap, RatioMode } from '../util-ratio/ratio.types';

export interface MonthlySettings extends BaseEntity {
    yearMonth: YearMonth;
    ratioMode: RatioMode;
    /**
     * Manual contribution shares keyed by `Member.id` in basis points (10000 = 100.00%).
     * Used when `ratioMode === 'CUSTOM'`; `null` when using automatic `BY_INCOME` calculation.
     */
    customShareBasisPointsByMemberId: Nullable<CustomShareBasisPointsMap>;
}
