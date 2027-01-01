import { Component, computed, effect, input, output, signal } from '@angular/core';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Category } from '@finances-app/shared/data/category.model';
import { Member } from '@finances-app/shared/data/member.model';
import { PaymentDestination } from '@finances-app/shared/data/payment-destination.model';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { SelectOption } from '@finances-app/shared/ui-form-fields/select-field.types';
import { SelectFieldComponent } from '@finances-app/shared/ui-form-fields/select-field/select-field.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { YearMonth } from '@finances-app/shared/util-date/year-month.types';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { centsToPlnNumber } from '@finances-app/shared/util-money/cents-to-pln-number/cents-to-pln-number';
import {
    ObligationTemplate,
    SaveObligationTemplateInput,
} from '../../data/obligation-template.model';
import {
    parseDueDayOfMonth,
    parseNonNegativePlnCents,
} from '../../util-obligations/obligation-input-parsers/obligation-input-parsers';
import {
    getBillingCycleLabel,
    getObligationKindLabel,
    getPayerModeLabel,
    getVariableStrategyLabel,
} from '../../util-obligations/obligation-labels/obligation-labels';
import {
    BillingCycle,
    ObligationKind,
    PayerAssignmentMode,
    VariableStrategy,
} from '../../util-obligations/obligation-planning.types';
import { ObligationFormModel } from '../obligation-form.types';

const MAX_NAME_LENGTH = 60;
const KIND_OPTIONS: readonly SelectOption<ObligationKind>[] = [
    { value: 'FIXED_BILL', label: getObligationKindLabel('FIXED_BILL') },
    { value: 'VARIABLE_BILL', label: getObligationKindLabel('VARIABLE_BILL') },
    { value: 'JOINT_POOL', label: getObligationKindLabel('JOINT_POOL') },
];
const PAYER_MODE_OPTIONS: readonly SelectOption<PayerAssignmentMode>[] = [
    { value: 'AUTO_OPTIMAL', label: getPayerModeLabel('AUTO_OPTIMAL') },
    { value: 'PINNED_MEMBER', label: getPayerModeLabel('PINNED_MEMBER') },
    { value: 'JOINT_ACCOUNT', label: getPayerModeLabel('JOINT_ACCOUNT') },
];
const BILLING_CYCLE_OPTIONS: readonly SelectOption<BillingCycle>[] = [
    { value: 'MONTHLY', label: getBillingCycleLabel('MONTHLY') },
    { value: 'BIMONTHLY', label: getBillingCycleLabel('BIMONTHLY') },
    { value: 'QUARTERLY', label: getBillingCycleLabel('QUARTERLY') },
    { value: 'IRREGULAR', label: getBillingCycleLabel('IRREGULAR') },
];
const VARIABLE_STRATEGY_OPTIONS: readonly SelectOption<VariableStrategy>[] = [
    {
        value: 'ESTIMATE_THEN_ACTUAL',
        label: getVariableStrategyLabel('ESTIMATE_THEN_ACTUAL'),
    },
    { value: 'INVOICE_ONLY', label: getVariableStrategyLabel('INVOICE_ONLY') },
    { value: 'MONTHLY_RESERVE', label: getVariableStrategyLabel('MONTHLY_RESERVE') },
];

@Component({
    selector: 'app-obligation-form',
    imports: [FormActionsComponent, MatButton, SelectFieldComponent, TextFieldComponent],
    templateUrl: './obligation-form.component.html',
    styleUrl: './obligation-form.component.scss',
})
export class ObligationFormComponent {
    public readonly template = input<ObligationTemplate | null>(null);
    public readonly categories = input.required<readonly Category[]>();
    public readonly destinations = input.required<readonly PaymentDestination[]>();
    public readonly members = input.required<readonly Member[]>();
    public readonly defaultMonth = input.required<YearMonth>();
    public readonly saving = input(false);

    public readonly submitted = output<SaveObligationTemplateInput>();
    public readonly cancelled = output<void>();

    protected readonly kindOptions = KIND_OPTIONS;
    protected readonly payerModeOptions = PAYER_MODE_OPTIONS;
    protected readonly billingCycleOptions = BILLING_CYCLE_OPTIONS;
    protected readonly variableStrategyOptions = VARIABLE_STRATEGY_OPTIONS;
    protected readonly categoryOptions = computed(() =>
        this.categories().map((item) => ({ value: item.id, label: item.name })),
    );
    protected readonly destinationOptions = computed(() =>
        this.destinations().map((item) => ({ value: item.id, label: item.name })),
    );
    protected readonly memberOptions = computed(() =>
        this.members().map((item) => ({ value: item.id, label: item.name })),
    );
    protected readonly model = signal<ObligationFormModel>({
        name: '',
        categoryId: '',
        kind: 'FIXED_BILL',
        amountPln: '',
        dueDayOfMonth: '10',
        paymentDestinationId: '',
        payerAssignmentMode: 'AUTO_OPTIMAL',
        pinnedMemberId: '',
        billingCycle: 'MONTHLY',
        variableStrategy: 'ESTIMATE_THEN_ACTUAL',
    });
    protected readonly obligationForm = this.createObligationForm();
    protected readonly isVariableBill = computed(() => this.model().kind === 'VARIABLE_BILL');
    protected readonly showPayerMode = computed(
        () =>
            this.model().kind !== 'JOINT_POOL' &&
            !(
                this.model().kind === 'VARIABLE_BILL' &&
                this.model().variableStrategy === 'MONTHLY_RESERVE'
            ),
    );
    protected readonly showPinnedMember = computed(
        () => this.showPayerMode() && this.model().payerAssignmentMode === 'PINNED_MEMBER',
    );

    constructor() {
        effect(() => this.syncModelFromInput());
    }

    protected onSubmit(): void {
        if (this.obligationForm().invalid() || this.saving()) {
            return;
        }

        const current = this.model();
        const amountCents = parseNonNegativePlnCents(current.amountPln);
        const dueDayOfMonth = parseDueDayOfMonth(current.dueDayOfMonth);

        if (amountCents === null || dueDayOfMonth === null) {
            return;
        }

        const existing = this.template();
        const isVariable = current.kind === 'VARIABLE_BILL';
        const variableStrategy: VariableStrategy = isVariable ? current.variableStrategy : 'NONE';
        const billingCycle: BillingCycle = isVariable ? current.billingCycle : 'MONTHLY';
        const payerAssignmentMode: PayerAssignmentMode =
            current.kind === 'JOINT_POOL' || variableStrategy === 'MONTHLY_RESERVE'
                ? 'JOINT_ACCOUNT'
                : current.payerAssignmentMode;

        this.submitted.emit({
            id: existing?.id,
            name: current.name.trim(),
            categoryId: current.categoryId,
            kind: current.kind,
            defaultAmountCents: amountCents,
            dueDayOfMonth,
            paymentDestinationId: current.paymentDestinationId,
            payerAssignmentMode,
            pinnedMemberId: payerAssignmentMode === 'PINNED_MEMBER' ? current.pinnedMemberId : null,
            billingCycle,
            variableStrategy,
            isActive: existing ? existing.isActive : true,
            activeFromMonth: existing ? existing.activeFromMonth : this.defaultMonth(),
        });
    }

    private createObligationForm() {
        return form(this.model, (path) => {
            required(path.name, { message: 'Nazwa jest wymagana.' });
            validate(path.name, notBlank('Nazwa jest wymagana.'));
            maxLength(path.name, MAX_NAME_LENGTH, { message: 'Maksymalnie 60 znaków.' });
            required(path.categoryId, { message: 'Wybierz kategorię.' });
            required(path.paymentDestinationId, { message: 'Wybierz miejsce płatności.' });
            validate(path.amountPln, ({ value }) => {
                if (parseNonNegativePlnCents(value()) === null) {
                    return { kind: 'invalidAmount', message: 'Podaj poprawną kwotę (np. 350,00).' };
                }

                return null;
            });
            validate(path.dueDayOfMonth, ({ value }) => {
                if (parseDueDayOfMonth(value()) === null) {
                    return { kind: 'invalidDueDay', message: 'Podaj dzień od 1 do 31.' };
                }

                return null;
            });
            validate(path.pinnedMemberId, ({ value, valueOf }) => {
                const isForcedJoint =
                    valueOf(path.kind) === 'JOINT_POOL' ||
                    (valueOf(path.kind) === 'VARIABLE_BILL' &&
                        valueOf(path.variableStrategy) === 'MONTHLY_RESERVE');

                if (
                    !isForcedJoint &&
                    valueOf(path.payerAssignmentMode) === 'PINNED_MEMBER' &&
                    value().trim().length === 0
                ) {
                    return { kind: 'requiredMember', message: 'Wybierz domownika.' };
                }

                return null;
            });
        });
    }

    private syncModelFromInput(): void {
        const existing = this.template();
        const fallbackCategory = this.categories()[0]?.id ?? '';
        const fallbackDestination = this.destinations()[0]?.id ?? '';
        const fallbackMember = this.members()[0]?.id ?? '';

        if (existing) {
            this.model.set({
                name: existing.name,
                categoryId: existing.categoryId,
                kind: existing.kind,
                amountPln: centsToPlnNumber(existing.defaultAmountCents).toFixed(2),
                dueDayOfMonth: String(existing.dueDayOfMonth),
                paymentDestinationId: existing.paymentDestinationId,
                payerAssignmentMode: existing.payerAssignmentMode,
                pinnedMemberId: existing.pinnedMemberId ?? fallbackMember,
                billingCycle: existing.billingCycle,
                variableStrategy:
                    existing.variableStrategy === 'NONE'
                        ? 'ESTIMATE_THEN_ACTUAL'
                        : existing.variableStrategy,
            });
        } else {
            this.model.set({
                name: '',
                categoryId: fallbackCategory,
                kind: 'FIXED_BILL',
                amountPln: '',
                dueDayOfMonth: '10',
                paymentDestinationId: fallbackDestination,
                payerAssignmentMode: 'AUTO_OPTIMAL',
                pinnedMemberId: fallbackMember,
                billingCycle: 'MONTHLY',
                variableStrategy: 'ESTIMATE_THEN_ACTUAL',
            });
        }
    }
}
