import { describe, expect, it } from 'vitest';
import {
    getAmountStatusLabel,
    getBillingCycleLabel,
    getObligationKindLabel,
    getPayerModeLabel,
    getVariableStrategyLabel,
} from './obligation-labels';

describe('obligation-labels', () => {
    it('returns Polish labels for obligation kinds, cycles, strategies, payer modes, and statuses', () => {
        expect(getObligationKindLabel('FIXED_BILL')).toBe('Rachunek stały');
        expect(getObligationKindLabel('VARIABLE_BILL')).toBe('Rachunek zmienny');
        expect(getObligationKindLabel('JOINT_POOL')).toBe('Pula wspólna');
        expect(getBillingCycleLabel('BIMONTHLY')).toBe('Dwumiesięczny');
        expect(getVariableStrategyLabel('ESTIMATE_THEN_ACTUAL')).toBe('Szacunek -> faktura');
        expect(getVariableStrategyLabel('INVOICE_ONLY')).toBe('Tylko po fakturze');
        expect(getVariableStrategyLabel('MONTHLY_RESERVE')).toBe(
            'Stała rezerwa na koncie wspólnym',
        );
        expect(getPayerModeLabel('AUTO_OPTIMAL')).toBe('Automatycznie');
        expect(getAmountStatusLabel('SKIPPED_CYCLE')).toBe('Pominięty cykl');
    });
});
