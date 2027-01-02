import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { applyEach, FieldTree, form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import {
    MatStep,
    MatStepLabel,
    MatStepper,
    MatStepperNext,
    MatStepperPrevious,
} from '@angular/material/stepper';
import { Router } from '@angular/router';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { AccountFieldsGroupComponent } from '../../ui-account-fields-group/account-fields-group/account-fields-group.component';
import { MemberFieldsGroupComponent } from '../../ui-member-fields-group/member-fields-group/member-fields-group.component';
import {
    buildDefaultPersonalAccountName,
    buildOnboardingMemberSlots,
    createInitialAccountsDraft,
    createInitialMembersDraft,
    MVP_ONBOARDING_MEMBER_COUNT,
} from '../onboarding-wizard-helpers/onboarding-wizard-helpers';
import {
    OnboardingAccountsDraft,
    OnboardingMemberDraft,
    OnboardingSummaryAccount,
} from '../onboarding-wizard.types';

const MAX_NAME_LENGTH = 40;
const MAX_HINT_LENGTH = 80;

@Component({
    selector: 'app-onboarding-wizard-page',
    imports: [
        AccountFieldsGroupComponent,
        FormActionsComponent,
        MatButton,
        MatCard,
        MatCardContent,
        MatCardHeader,
        MatCardTitle,
        MatIcon,
        MatStep,
        MatStepLabel,
        MatStepper,
        MatStepperNext,
        MatStepperPrevious,
        MemberFieldsGroupComponent,
    ],
    templateUrl: './onboarding-wizard-page.component.html',
    styleUrl: './onboarding-wizard-page.component.scss',
})
export class OnboardingWizardPageComponent {
    private readonly store = inject(HouseholdDirectoryStore);
    private readonly router = inject(Router);
    private readonly editedPersonalAccountKeys = new Set<string>();

    protected readonly colorPalette = MEMBER_COLOR_PALETTE;
    protected readonly saving = signal(false);
    protected readonly submitError = signal<Nullable<string>>(null);
    protected readonly membersModel = signal<OnboardingMemberDraft[]>(
        createInitialMembersDraft(MVP_ONBOARDING_MEMBER_COUNT),
    );
    protected readonly accountsModel = signal<OnboardingAccountsDraft>(
        createInitialAccountsDraft(MVP_ONBOARDING_MEMBER_COUNT),
    );
    protected readonly membersForm = this.createMembersForm();
    protected readonly accountsForm = this.createAccountsForm();
    protected readonly memberSlots = computed(() =>
        buildOnboardingMemberSlots(this.membersModel().length),
    );
    protected readonly summaryAccounts = computed(() => this.buildSummaryAccounts());

    constructor() {
        effect(() => this.syncPersonalAccountNames());
    }

    protected selectMemberColor(memberField: FieldTree<OnboardingMemberDraft>, hex: string): void {
        memberField.colorHex().value.set(hex);
    }

    protected markPersonalAccountEdited(memberKey: string): void {
        this.editedPersonalAccountKeys.add(memberKey);
    }

    protected async onSubmit(): Promise<void> {
        if (this.membersForm().invalid() || this.accountsForm().invalid() || this.saving()) {
            return;
        }

        this.saving.set(true);
        this.submitError.set(null);

        try {
            const members = this.membersModel();
            const accounts = this.accountsModel();

            await this.store.completeOnboarding({
                jointAccountName: accounts.jointAccountName,
                jointAccountHint: accounts.jointAccountHint,
                members: members.map((member, index) => ({
                    name: member.name,
                    colorHex: member.colorHex,
                    personalAccountName: accounts.personalAccounts[index]?.name ?? '',
                    personalAccountHint: accounts.personalAccounts[index]?.hint ?? '',
                })),
            });
            await this.router.navigateByUrl('/budget');
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : 'Nie udało się zapisać konfiguracji domu.';

            this.submitError.set(message);
        } finally {
            this.saving.set(false);
        }
    }

    private createMembersForm() {
        return form(this.membersModel, (membersPath) => {
            applyEach(membersPath, (memberPath) => {
                required(memberPath.name, { message: 'Podaj imię domownika.' });
                validate(memberPath.name, notBlank('Podaj imię domownika.'));
                maxLength(memberPath.name, MAX_NAME_LENGTH, { message: 'Maksymalnie 40 znaków.' });
            });
        });
    }

    private createAccountsForm() {
        return form(this.accountsModel, (path) => {
            required(path.jointAccountName, { message: 'Podaj nazwę konta wspólnego.' });
            validate(path.jointAccountName, notBlank('Podaj nazwę konta wspólnego.'));
            maxLength(path.jointAccountName, MAX_NAME_LENGTH, {
                message: 'Maksymalnie 40 znaków.',
            });
            maxLength(path.jointAccountHint, MAX_HINT_LENGTH, {
                message: 'Maksymalnie 80 znaków.',
            });

            applyEach(path.personalAccounts, (accountPath) => {
                required(accountPath.name, { message: 'Podaj nazwę konta osobistego.' });
                validate(accountPath.name, notBlank('Podaj nazwę konta osobistego.'));
                maxLength(accountPath.name, MAX_NAME_LENGTH, {
                    message: 'Maksymalnie 40 znaków.',
                });
                maxLength(accountPath.hint, MAX_HINT_LENGTH, {
                    message: 'Maksymalnie 80 znaków.',
                });
            });
        });
    }

    private syncPersonalAccountNames(): void {
        const members = this.membersModel();

        untracked(() => {
            members.forEach((member, index) => {
                if (this.editedPersonalAccountKeys.has(member.key)) {
                    return;
                }

                const accountField = this.accountsForm.personalAccounts[index];
                const nextName = buildDefaultPersonalAccountName(member.name);

                if (accountField && accountField.name().value() !== nextName) {
                    accountField.name().value.set(nextName);
                }
            });
        });
    }

    private buildSummaryAccounts(): readonly OnboardingSummaryAccount[] {
        const accounts = this.accountsModel();

        return [
            {
                key: 'joint',
                icon: 'account_balance',
                name: accounts.jointAccountName.trim(),
                hint: accounts.jointAccountHint.trim(),
            },
            ...accounts.personalAccounts.map((account) => ({
                key: account.memberKey,
                icon: 'credit_card',
                name: account.name.trim(),
                hint: account.hint.trim(),
            })),
        ];
    }
}
