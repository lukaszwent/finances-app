import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CURRENT_DATE_PROVIDER } from '../active-month/active-month.store';
import { HouseholdDirectoryRepository } from '../household-directory.repository';
import { FakeHouseholdDirectoryRepository } from './household-directory-repository.fake';
import { HouseholdDirectoryStore } from './household-directory.store';

describe('HouseholdDirectoryStore', () => {
    function setup(nowMs = 1_767_139_200_000) {
        const repo = new FakeHouseholdDirectoryRepository();

        TestBed.configureTestingModule({
            providers: [
                { provide: HouseholdDirectoryRepository, useValue: repo },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date(nowMs) },
            ],
        });

        const store = TestBed.inject(HouseholdDirectoryStore);

        return { store, repo };
    }

    it('seeds default categories, coalesces concurrent ensureLoaded calls, and marks unconfigured when empty', async () => {
        const { store, repo } = setup();

        expect(store.state()).toEqual({ status: 'idle' });

        await Promise.all([store.ensureLoaded(), store.ensureLoaded()]);

        expect(repo.seedCalls).toBe(1);
        expect(store.state()).toEqual({ status: 'success' });
        expect(store.isConfigured()).toBe(false);
        expect(store.categories()).toHaveLength(9);
    });

    it('exposes error state when loading fails and allows retrying', async () => {
        const { store, repo } = setup();

        repo.failNextLoadWith = new Error('Brak dostępu do IndexedDB');
        await store.ensureLoaded();

        expect(store.state()).toEqual({ status: 'error', message: 'Brak dostępu do IndexedDB' });

        await store.reload();

        expect(store.state()).toEqual({ status: 'success' });
    });

    it('completes onboarding with validated names and marks household configured', async () => {
        const { store } = setup(1_000);

        await expect(
            store.completeOnboarding({
                jointAccountName: 'Wspólne',
                jointAccountHint: '',
                members: [
                    {
                        name: 'Jan',
                        colorHex: '#1565C0',
                        personalAccountName: 'Osobiste 1',
                        personalAccountHint: '',
                    },
                ],
            }),
        ).rejects.toThrow('Dodaj co najmniej dwóch domowników.');

        await expect(
            store.completeOnboarding({
                jointAccountName: 'Wspólne',
                jointAccountHint: '',
                members: [
                    {
                        name: '   ',
                        colorHex: '#1565C0',
                        personalAccountName: 'Osobiste 1',
                        personalAccountHint: '',
                    },
                    {
                        name: 'Ania',
                        colorHex: '#AD1457',
                        personalAccountName: 'Osobiste 2',
                        personalAccountHint: '',
                    },
                ],
            }),
        ).rejects.toThrow();

        await store.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '...0001',
            members: [
                {
                    name: '  Jan ',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank Jan',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO Ania',
                    personalAccountHint: '',
                },
            ],
        });

        expect(store.isConfigured()).toBe(true);
        expect(store.members().map((m) => m.name)).toEqual(['Jan', 'Ania']);
        expect(store.jointAccounts()).toHaveLength(1);
        expect(store.personalAccounts()).toHaveLength(2);
        expect(store.externalPayees()).toHaveLength(0);
        expect(store.categories()).toHaveLength(9);
    });

    it('supports onboarding and updating 3 household members', async () => {
        const { store } = setup(1_500);

        await store.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '',
            members: [
                {
                    name: 'Jan',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank Jan',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO Ania',
                    personalAccountHint: '',
                },
                {
                    name: 'Marek',
                    colorHex: '#2E7D32',
                    personalAccountName: 'ING Marek',
                    personalAccountHint: '',
                },
            ],
        });

        expect(store.isConfigured()).toBe(true);
        expect(store.members().map((m) => m.name)).toEqual(['Jan', 'Ania', 'Marek']);
        expect(store.members().map((m) => m.roleOrder)).toEqual([1, 2, 3]);
        expect(store.personalAccounts()).toHaveLength(3);

        const third = store.members()[2];

        await store.updateMembers([{ id: third.id, name: 'Marek K.', colorHex: '#00695C' }]);
        expect(store.members()[2].name).toBe('Marek K.');
        expect(store.members()[2].colorHex).toBe('#00695C');
    });

    it('updates both members while preserving id, createdAt, roleOrder and bumping updatedAt', async () => {
        const { store, repo } = setup(2_000);

        await store.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '',
            members: [
                {
                    name: 'Jan',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO',
                    personalAccountHint: '',
                },
            ],
        });

        const [first, second] = store.members();

        await store.updateMembers([
            { id: first.id, name: '  Jan K. ', colorHex: '#2E7D32' },
            { id: second.id, name: 'Anna', colorHex: '#6A1B9A' },
        ]);

        const updated = store.members();

        expect(updated[0].id).toBe(first.id);
        expect(updated[0].createdAt).toBe(first.createdAt);
        expect(updated[0].roleOrder).toBe(1);
        expect(updated[0].name).toBe('Jan K.');
        expect(updated[0].colorHex).toBe('#2E7D32');
        expect(updated[1].name).toBe('Anna');
        expect(updated[1].colorHex).toBe('#6A1B9A');
        expect(repo.members[0].updatedAt).toBe(2_000);
    });

    it('creates and updates payment destinations, requiring owner for personal accounts and setting default if missing', async () => {
        const { store } = setup(3_000);

        await store.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '',
            members: [
                {
                    name: 'Jan',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO',
                    personalAccountHint: '',
                },
            ],
        });

        await expect(
            store.savePaymentDestination({
                name: 'Bez właściciela',
                kind: 'PERSONAL_ACCOUNT',
                ownerMemberId: null,
                accountNumberOrHint: '',
            }),
        ).rejects.toThrow();

        const payee = await store.savePaymentDestination({
            name: '  Wspólnota mieszkaniowa ',
            kind: 'EXTERNAL_PAYEE',
            ownerMemberId: store.members()[0].id,
            accountNumberOrHint: ' ...9999 ',
        });

        expect(payee.ownerMemberId).toBeNull();
        expect(payee.name).toBe('Wspólnota mieszkaniowa');
        expect(payee.accountNumberOrHint).toBe('...9999');
        expect(store.externalPayees()).toHaveLength(1);

        const member1 = store.members()[0];

        await store.deletePaymentDestination(member1.defaultPersonalAccountId!);
        expect(store.members()[0].defaultPersonalAccountId).toBeNull();

        const newPersonal = await store.savePaymentDestination({
            name: 'Nowe konto Jana',
            kind: 'PERSONAL_ACCOUNT',
            ownerMemberId: member1.id,
            accountNumberOrHint: '',
        });

        expect(store.members()[0].defaultPersonalAccountId).toBe(newPersonal.id);
    });

    it('blocks deleting the last joint account and reassigns defaultPersonalAccountId when another personal account exists', async () => {
        const { store } = setup(4_000);

        await store.completeOnboarding({
            jointAccountName: 'Konto wspólne',
            jointAccountHint: '',
            members: [
                {
                    name: 'Jan',
                    colorHex: '#1565C0',
                    personalAccountName: 'mBank',
                    personalAccountHint: '',
                },
                {
                    name: 'Ania',
                    colorHex: '#AD1457',
                    personalAccountName: 'PKO',
                    personalAccountHint: '',
                },
            ],
        });

        const jointAccount = store.jointAccounts()[0];

        await expect(store.deletePaymentDestination(jointAccount.id)).rejects.toThrow(
            'Musi pozostać co najmniej jedno konto wspólne.',
        );

        await store.savePaymentDestination({
            name: 'Drugie wspólne',
            kind: 'JOINT_ACCOUNT',
            ownerMemberId: null,
            accountNumberOrHint: '',
        });
        await store.deletePaymentDestination(jointAccount.id);
        expect(store.jointAccounts()).toHaveLength(1);

        const member1 = store.members()[0];
        const firstPersonalId = member1.defaultPersonalAccountId!;
        const secondPersonal = await store.savePaymentDestination({
            name: 'Revolut Jan',
            kind: 'PERSONAL_ACCOUNT',
            ownerMemberId: member1.id,
            accountNumberOrHint: '',
        });

        await store.deletePaymentDestination(firstPersonalId);
        expect(store.members()[0].defaultPersonalAccountId).toBe(secondPersonal.id);
    });

    it('manages categories: enforces unique names, allows editing system categories, blocks deleting system categories, and soft-deletes custom ones', async () => {
        const { store, repo } = setup(5_000);

        await store.ensureLoaded();

        const systemCategory = store.categories()[0];

        await store.saveCategory({
            id: systemCategory.id,
            name: '  Kredyt mieszkaniowy ',
            icon: 'apartment',
        });
        expect(store.categories()[0].name).toBe('Kredyt mieszkaniowy');
        expect(store.categories()[0].icon).toBe('apartment');
        expect(store.categories()[0].isSystem).toBe(true);

        await expect(store.deleteCategory(systemCategory.id)).rejects.toThrow(
            'Nie można usunąć kategorii systemowej.',
        );

        await expect(
            store.saveCategory({
                name: 'kredyt mieszkaniowy',
                icon: 'home',
            }),
        ).rejects.toThrow();

        const custom = await store.saveCategory({
            name: '  Zwierzęta ',
            icon: 'pets',
        });

        expect(custom.isSystem).toBe(false);
        expect(custom.name).toBe('Zwierzęta');
        expect(store.categories()).toHaveLength(10);

        await store.deleteCategory(custom.id);
        expect(store.categories()).toHaveLength(9);
        expect(repo.categories.find((c) => c.id === custom.id)?.deletedAt).toBe(5_000);
    });
});
