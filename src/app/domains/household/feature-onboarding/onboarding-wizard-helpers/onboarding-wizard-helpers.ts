import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import {
    OnboardingAccountsDraft,
    OnboardingMemberDraft,
    OnboardingMemberSlotConfig,
} from '../onboarding-wizard.types';

export const MVP_ONBOARDING_MEMBER_COUNT = 2;
export const DEFAULT_JOINT_ACCOUNT_NAME = 'Konto wspólne';

export function createOnboardingMemberSlotConfig(index: number): OnboardingMemberSlotConfig {
    const ordinal = index + 1;
    const key = `member${ordinal}`;

    return {
        key,
        index,
        label: `Osoba ${ordinal}`,
        nameLabel: `Imię osoby ${ordinal}`,
        colorGroupLabel: `Kolor osoby ${ordinal}`,
        defaultColorHex: MEMBER_COLOR_PALETTE[index % MEMBER_COLOR_PALETTE.length].hex,
        autocomplete: index === 0 ? 'given-name' : 'off',
        nameTestId: `${key}-name`,
        colorTestId: `${key}-colors`,
        accountNameTestId: `${key}-account-name`,
        accountHintTestId: `${key}-account-hint`,
    };
}

export function buildOnboardingMemberSlots(count: number): readonly OnboardingMemberSlotConfig[] {
    return Array.from({ length: count }, (_, index) => createOnboardingMemberSlotConfig(index));
}

export function buildDefaultPersonalAccountName(memberName: string): string {
    const trimmed = memberName.trim();

    return trimmed ? `Konto osobiste – ${trimmed}` : '';
}

export function createInitialMembersDraft(count: number): OnboardingMemberDraft[] {
    return buildOnboardingMemberSlots(count).map((slot) => ({
        key: slot.key,
        name: '',
        colorHex: slot.defaultColorHex,
    }));
}

export function createInitialAccountsDraft(count: number): OnboardingAccountsDraft {
    return {
        jointAccountName: DEFAULT_JOINT_ACCOUNT_NAME,
        jointAccountHint: '',
        personalAccounts: buildOnboardingMemberSlots(count).map((slot) => ({
            memberKey: slot.key,
            name: '',
            hint: '',
        })),
    };
}
