import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import { describe, expect, it } from 'vitest';
import {
    buildDefaultPersonalAccountName,
    buildOnboardingMemberSlots,
    createInitialAccountsDraft,
    createInitialMembersDraft,
    createOnboardingMemberSlotConfig,
    DEFAULT_JOINT_ACCOUNT_NAME,
    MVP_ONBOARDING_MEMBER_COUNT,
} from './onboarding-wizard-helpers';

describe('onboarding-wizard-helpers', () => {
    it('creates member slot config with expected labels, testIds, autocomplete, and palette cycling', () => {
        const first = createOnboardingMemberSlotConfig(0);
        const second = createOnboardingMemberSlotConfig(1);
        const wrapped = createOnboardingMemberSlotConfig(MEMBER_COLOR_PALETTE.length);

        expect(first).toEqual({
            key: 'member1',
            index: 0,
            label: 'Osoba 1',
            nameLabel: 'Imię osoby 1',
            colorGroupLabel: 'Kolor osoby 1',
            defaultColorHex: MEMBER_COLOR_PALETTE[0].hex,
            autocomplete: 'given-name',
            nameTestId: 'member1-name',
            colorTestId: 'member1-colors',
            accountNameTestId: 'member1-account-name',
            accountHintTestId: 'member1-account-hint',
        });
        expect(second.key).toBe('member2');
        expect(second.autocomplete).toBe('off');
        expect(second.defaultColorHex).toBe(MEMBER_COLOR_PALETTE[1].hex);
        expect(wrapped.defaultColorHex).toBe(MEMBER_COLOR_PALETTE[0].hex);
        expect(wrapped.nameTestId).toBe(`member${MEMBER_COLOR_PALETTE.length + 1}-name`);
    });

    it('builds the requested number of member slots', () => {
        const twoSlots = buildOnboardingMemberSlots(MVP_ONBOARDING_MEMBER_COUNT);
        const threeSlots = buildOnboardingMemberSlots(3);

        expect(twoSlots.map((slot) => slot.key)).toEqual(['member1', 'member2']);
        expect(threeSlots.map((slot) => slot.key)).toEqual(['member1', 'member2', 'member3']);
    });

    it('builds default personal account name from trimmed member name or returns empty string when blank', () => {
        expect(buildDefaultPersonalAccountName('')).toBe('');
        expect(buildDefaultPersonalAccountName('   ')).toBe('');
        expect(buildDefaultPersonalAccountName('  Jan ')).toBe('Konto osobiste – Jan');
    });

    it('creates matching initial members and accounts drafts', () => {
        const members = createInitialMembersDraft(3);
        const accounts = createInitialAccountsDraft(3);

        expect(members).toEqual([
            { key: 'member1', name: '', colorHex: MEMBER_COLOR_PALETTE[0].hex },
            { key: 'member2', name: '', colorHex: MEMBER_COLOR_PALETTE[1].hex },
            { key: 'member3', name: '', colorHex: MEMBER_COLOR_PALETTE[2].hex },
        ]);
        expect(accounts).toEqual({
            jointAccountName: DEFAULT_JOINT_ACCOUNT_NAME,
            jointAccountHint: '',
            personalAccounts: [
                { memberKey: 'member1', name: '', hint: '' },
                { memberKey: 'member2', name: '', hint: '' },
                { memberKey: 'member3', name: '', hint: '' },
            ],
        });
    });
});
