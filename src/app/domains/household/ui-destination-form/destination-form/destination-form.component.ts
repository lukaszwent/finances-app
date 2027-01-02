import { Component, computed, effect, input, output, signal } from '@angular/core';
import { form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Member } from '@finances-app/shared/data/member.model';
import {
    PaymentDestination,
    PaymentDestinationKind,
    SavePaymentDestinationInput,
} from '@finances-app/shared/data/payment-destination.model';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { SelectOption } from '@finances-app/shared/ui-form-fields/select-field.types';
import { SelectFieldComponent } from '@finances-app/shared/ui-form-fields/select-field/select-field.component';
import { TextFieldComponent } from '@finances-app/shared/ui-form-fields/text-field/text-field.component';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { DestinationFormModel } from '../destination-form.types';

const MAX_NAME_LENGTH = 50;
const MAX_HINT_LENGTH = 100;
const KIND_OPTIONS: readonly SelectOption<PaymentDestinationKind>[] = [
    { value: 'JOINT_ACCOUNT', label: 'Konto wspólne' },
    { value: 'PERSONAL_ACCOUNT', label: 'Konto osobiste' },
    { value: 'EXTERNAL_PAYEE', label: 'Odbiorca zewnętrzny' },
];

@Component({
    selector: 'app-destination-form',
    imports: [FormActionsComponent, MatButton, SelectFieldComponent, TextFieldComponent],
    templateUrl: './destination-form.component.html',
    styleUrl: './destination-form.component.scss',
})
export class DestinationFormComponent {
    public readonly destination = input<Nullable<PaymentDestination>>(null);
    public readonly initialKind = input<PaymentDestinationKind>('EXTERNAL_PAYEE');
    public readonly members = input.required<readonly Member[]>();
    public readonly saving = input(false);

    public readonly submitted = output<SavePaymentDestinationInput>();
    public readonly cancelled = output<void>();

    protected readonly kindOptions = KIND_OPTIONS;
    protected readonly ownerOptions = computed(() =>
        this.members().map((member) => ({ value: member.id, label: member.name })),
    );
    protected readonly model = signal<DestinationFormModel>({
        kind: 'EXTERNAL_PAYEE',
        name: '',
        ownerMemberId: '',
        accountNumberOrHint: '',
    });
    protected readonly destForm = this.createDestinationForm();

    constructor() {
        effect(() => this.syncModelFromInput());
    }

    protected onSubmit(): void {
        if (this.destForm().invalid() || this.saving()) {
            return;
        }

        const current = this.model();
        const existing = this.destination();

        this.submitted.emit({
            id: existing?.id,
            kind: current.kind,
            name: current.name.trim(),
            ownerMemberId: current.kind === 'PERSONAL_ACCOUNT' ? current.ownerMemberId : null,
            accountNumberOrHint: current.accountNumberOrHint.trim(),
        });
    }

    private createDestinationForm() {
        return form(this.model, (path) => {
            required(path.name, { message: 'Nazwa jest wymagana.' });
            validate(path.name, notBlank('Nazwa jest wymagana.'));
            maxLength(path.name, MAX_NAME_LENGTH, { message: 'Maksymalnie 50 znaków.' });
            maxLength(path.accountNumberOrHint, MAX_HINT_LENGTH, {
                message: 'Maksymalnie 100 znaków.',
            });
            validate(path.ownerMemberId, ({ value, valueOf }) => {
                if (valueOf(path.kind) === 'PERSONAL_ACCOUNT' && value().trim().length === 0) {
                    return { kind: 'requiredOwner', message: 'Wybierz właściciela konta.' };
                }

                return null;
            });
        });
    }

    private syncModelFromInput(): void {
        const existing = this.destination();
        const fallbackOwner = this.members()[0]?.id ?? '';

        if (existing) {
            this.model.set({
                kind: existing.kind,
                name: existing.name,
                ownerMemberId: existing.ownerMemberId ?? fallbackOwner,
                accountNumberOrHint: existing.accountNumberOrHint,
            });
        } else {
            this.model.set({
                kind: this.initialKind(),
                name: '',
                ownerMemberId: fallbackOwner,
                accountNumberOrHint: '',
            });
        }
    }
}
