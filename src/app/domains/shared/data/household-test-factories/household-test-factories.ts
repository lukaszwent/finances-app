import { Category } from '../category.model';
import { OnboardingSetupInput } from '../household-directory.model';
import { Member, MEMBER_COLOR_PALETTE } from '../member.model';
import { PaymentDestination } from '../payment-destination.model';

const DEFAULT_TIMESTAMP = 1_000;

export function createMember(overrides: Partial<Member> = {}): Member {
    return {
        id: 'member-1',
        createdAt: DEFAULT_TIMESTAMP,
        updatedAt: DEFAULT_TIMESTAMP,
        deletedAt: null,
        name: 'Jan',
        colorHex: MEMBER_COLOR_PALETTE[0].hex,
        roleOrder: 1,
        defaultPersonalAccountId: 'personal-1',
        ...overrides,
    };
}

export function createCategory(overrides: Partial<Category> = {}): Category {
    return {
        id: 'category-1',
        createdAt: DEFAULT_TIMESTAMP,
        updatedAt: DEFAULT_TIMESTAMP,
        deletedAt: null,
        name: 'Jedzenie i Dom',
        icon: 'shopping_cart',
        isSystem: false,
        ...overrides,
    };
}

export function createPaymentDestination(
    overrides: Partial<PaymentDestination> = {},
): PaymentDestination {
    return {
        id: 'destination-1',
        createdAt: DEFAULT_TIMESTAMP,
        updatedAt: DEFAULT_TIMESTAMP,
        deletedAt: null,
        name: 'Wspólnota mieszkaniowa',
        kind: 'EXTERNAL_PAYEE',
        ownerMemberId: null,
        accountNumberOrHint: '',
        ...overrides,
    };
}

export function createOnboardingPayload(
    overrides: Partial<OnboardingSetupInput> = {},
): OnboardingSetupInput {
    return {
        jointAccountName: 'Konto wspólne',
        jointAccountHint: '',
        members: overrides.members ?? [
            {
                name: 'Jan',
                colorHex: MEMBER_COLOR_PALETTE[0].hex,
                personalAccountName: 'mBank Jan',
                personalAccountHint: '',
            },
            {
                name: 'Ania',
                colorHex: MEMBER_COLOR_PALETTE[1].hex,
                personalAccountName: 'PKO Ania',
                personalAccountHint: '',
            },
        ],
        ...(overrides.jointAccountName !== undefined
            ? { jointAccountName: overrides.jointAccountName }
            : {}),
        ...(overrides.jointAccountHint !== undefined
            ? { jointAccountHint: overrides.jointAccountHint }
            : {}),
    };
}
