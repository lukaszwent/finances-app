import { Category, DEFAULT_SYSTEM_CATEGORIES } from './category.model';
import { createEntityMeta } from './create-entity-meta/create-entity-meta';
import { HouseholdDirectorySnapshot, OnboardingSetupInput } from './household-directory.model';
import { Member } from './member.model';
import { PaymentDestination } from './payment-destination.model';

export interface OnboardingEntities {
    members: Member[];
    paymentDestinations: PaymentDestination[];
}

export function buildDefaultSystemCategories(now: number): Category[] {
    return DEFAULT_SYSTEM_CATEGORIES.map((item, index) => ({
        ...createEntityMeta(now + index),
        name: item.name,
        icon: item.icon,
        isSystem: true,
    }));
}

export function buildOnboardingEntities(
    input: OnboardingSetupInput,
    now: number,
): OnboardingEntities {
    const jointAccount: PaymentDestination = {
        ...createEntityMeta(now),
        name: input.jointAccountName.trim(),
        kind: 'JOINT_ACCOUNT',
        ownerMemberId: null,
        accountNumberOrHint: input.jointAccountHint.trim(),
    };
    const members: Member[] = [];
    const personalAccounts: PaymentDestination[] = [];

    input.members.forEach((memberInput, index) => {
        const memberMeta = createEntityMeta(now + index);
        const personalAccount: PaymentDestination = {
            ...createEntityMeta(now + index + 1),
            name: memberInput.personalAccountName.trim(),
            kind: 'PERSONAL_ACCOUNT',
            ownerMemberId: memberMeta.id,
            accountNumberOrHint: memberInput.personalAccountHint.trim(),
        };
        const member: Member = {
            ...memberMeta,
            name: memberInput.name.trim(),
            colorHex: memberInput.colorHex,
            roleOrder: index + 1,
            defaultPersonalAccountId: personalAccount.id,
        };

        members.push(member);
        personalAccounts.push(personalAccount);
    });

    return {
        members,
        paymentDestinations: [jointAccount, ...personalAccounts],
    };
}

export function buildActiveSnapshot(
    members: readonly Member[],
    paymentDestinations: readonly PaymentDestination[],
    categories: readonly Category[],
): HouseholdDirectorySnapshot {
    return {
        members: members
            .filter((member) => member.deletedAt === null)
            .sort((a, b) => a.roleOrder - b.roleOrder)
            .map((member) => ({ ...member })),
        paymentDestinations: paymentDestinations
            .filter((destination) => destination.deletedAt === null)
            .sort((a, b) => a.createdAt - b.createdAt)
            .map((destination) => ({ ...destination })),
        categories: categories
            .filter((category) => category.deletedAt === null)
            .sort((a, b) => {
                if (a.isSystem !== b.isSystem) {
                    return a.isSystem ? -1 : 1;
                }

                return a.createdAt - b.createdAt;
            })
            .map((category) => ({ ...category })),
    };
}
