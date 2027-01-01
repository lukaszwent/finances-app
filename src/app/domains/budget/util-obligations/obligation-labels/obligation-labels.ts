import {
    AmountStatus,
    BillingCycle,
    ObligationKind,
    PayerAssignmentMode,
    VariableStrategy,
} from '../obligation-planning.types';

const OBLIGATION_KIND_LABELS: Record<ObligationKind, string> = {
    FIXED_BILL: 'Rachunek stały',
    VARIABLE_BILL: 'Rachunek zmienny',
    JOINT_POOL: 'Pula wspólna',
};

const BILLING_CYCLE_LABELS: Record<BillingCycle, string> = {
    MONTHLY: 'Miesięczny',
    BIMONTHLY: 'Dwumiesięczny',
    QUARTERLY: 'Kwartalny',
    IRREGULAR: 'Nieregularny',
};

const VARIABLE_STRATEGY_LABELS: Record<VariableStrategy, string> = {
    NONE: 'Stała kwota',
    ESTIMATE_THEN_ACTUAL: 'Szacunek -> faktura',
    INVOICE_ONLY: 'Tylko po fakturze',
    MONTHLY_RESERVE: 'Stała rezerwa na koncie wspólnym',
};

const PAYER_MODE_LABELS: Record<PayerAssignmentMode, string> = {
    AUTO_OPTIMAL: 'Automatycznie',
    PINNED_MEMBER: 'Przypisane do osoby',
    JOINT_ACCOUNT: 'Konto wspólne',
};

const AMOUNT_STATUS_LABELS: Record<AmountStatus, string> = {
    CONFIRMED: 'Potwierdzone',
    ESTIMATED: 'Szacowane',
    SKIPPED_CYCLE: 'Pominięty cykl',
};

export function getObligationKindLabel(kind: ObligationKind): string {
    return OBLIGATION_KIND_LABELS[kind];
}

export function getBillingCycleLabel(cycle: BillingCycle): string {
    return BILLING_CYCLE_LABELS[cycle];
}

export function getVariableStrategyLabel(strategy: VariableStrategy): string {
    return VARIABLE_STRATEGY_LABELS[strategy];
}

export function getPayerModeLabel(mode: PayerAssignmentMode): string {
    return PAYER_MODE_LABELS[mode];
}

export function getAmountStatusLabel(status: AmountStatus): string {
    return AMOUNT_STATUS_LABELS[status];
}
