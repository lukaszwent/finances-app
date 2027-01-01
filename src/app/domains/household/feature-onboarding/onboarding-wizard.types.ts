export interface OnboardingMemberSlotConfig {
    readonly key: string;
    readonly index: number;
    readonly label: string;
    readonly nameLabel: string;
    readonly colorGroupLabel: string;
    readonly defaultColorHex: string;
    readonly autocomplete: string;
    readonly nameTestId: string;
    readonly colorTestId: string;
    readonly accountNameTestId: string;
    readonly accountHintTestId: string;
}

export interface OnboardingMemberDraft {
    readonly key: string;
    name: string;
    colorHex: string;
}

export interface OnboardingPersonalAccountDraft {
    readonly memberKey: string;
    name: string;
    hint: string;
}

export interface OnboardingAccountsDraft {
    jointAccountName: string;
    jointAccountHint: string;
    personalAccounts: OnboardingPersonalAccountDraft[];
}

export interface OnboardingSummaryAccount {
    key: string;
    icon: string;
    name: string;
    hint: string;
}
