import { describe, expect, it } from 'vitest';
import { MEMBER_COLOR_PALETTE } from '../member.model';
import {
    createCategory,
    createMember,
    createOnboardingPayload,
    createPaymentDestination,
} from './household-test-factories';

describe('household-test-factories', () => {
    it('creates a default Member and applies overrides', () => {
        const member = createMember({ id: 'm-2', name: 'Ania', roleOrder: 2 });

        expect(member).toEqual({
            id: 'm-2',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            name: 'Ania',
            colorHex: MEMBER_COLOR_PALETTE[0].hex,
            roleOrder: 2,
            defaultPersonalAccountId: 'personal-1',
        });
    });

    it('creates a default Category and applies overrides', () => {
        const category = createCategory({ name: 'Kredyt hipoteczny', isSystem: true });

        expect(category).toEqual({
            id: 'category-1',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            name: 'Kredyt hipoteczny',
            icon: 'shopping_cart',
            isSystem: true,
        });
    });

    it('creates a default PaymentDestination and applies overrides', () => {
        const destination = createPaymentDestination({
            id: 'j-1',
            name: 'Konto wspólne ING',
            kind: 'JOINT_ACCOUNT',
            accountNumberOrHint: '...1111',
        });

        expect(destination).toEqual({
            id: 'j-1',
            createdAt: 1_000,
            updatedAt: 1_000,
            deletedAt: null,
            name: 'Konto wspólne ING',
            kind: 'JOINT_ACCOUNT',
            ownerMemberId: null,
            accountNumberOrHint: '...1111',
        });
    });

    it('creates a two-member OnboardingSetupInput and applies overrides', () => {
        const payload = createOnboardingPayload({ jointAccountHint: '...0001' });

        expect(payload.jointAccountName).toBe('Konto wspólne');
        expect(payload.jointAccountHint).toBe('...0001');
        expect(payload.members).toHaveLength(2);
        expect(payload.members.map((member) => member.name)).toEqual(['Jan', 'Ania']);
    });

    it('returns fresh default members on each onboarding payload call', () => {
        const first = createOnboardingPayload();
        const second = createOnboardingPayload();

        expect(first.members).not.toBe(second.members);
        expect(first.members[0]).not.toBe(second.members[0]);
    });
});
