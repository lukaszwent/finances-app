import { TestBed } from '@angular/core/testing';
import Dexie from 'dexie';
import { IDBKeyRange, indexedDB } from 'fake-indexeddb';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Nullable } from '../../util-types/nullability.types';
import { Category, DEFAULT_SYSTEM_CATEGORIES } from '../category.model';
import { FinancesDatabase } from '../finances-db/finances.db';
import { PaymentDestination } from '../payment-destination.model';
import { DexieHouseholdDirectoryRepository } from './dexie-household-directory.repository';

describe('DexieHouseholdDirectoryRepository', () => {
    let db: Nullable<FinancesDatabase> = null;
    let originalIndexedDb: typeof Dexie.dependencies.indexedDB;
    let originalIdbKeyRange: typeof Dexie.dependencies.IDBKeyRange;

    beforeAll(() => {
        originalIndexedDb = Dexie.dependencies.indexedDB;
        originalIdbKeyRange = Dexie.dependencies.IDBKeyRange;
        Dexie.dependencies.indexedDB = indexedDB;
        Dexie.dependencies.IDBKeyRange = IDBKeyRange;
    });

    afterAll(() => {
        Dexie.dependencies.indexedDB = originalIndexedDb;
        Dexie.dependencies.IDBKeyRange = originalIdbKeyRange;
    });

    function setup(): DexieHouseholdDirectoryRepository {
        TestBed.configureTestingModule({});
        db = TestBed.inject(FinancesDatabase);

        return TestBed.inject(DexieHouseholdDirectoryRepository);
    }

    afterEach(async () => {
        if (db) {
            await db.delete();
            db = null;
        }
    });

    it('seeds all 9 default system categories idempotently on first launch', async () => {
        const repository = setup();

        await repository.seedDefaultCategoriesIfNeeded(1_700_000_000_000);
        await repository.seedDefaultCategoriesIfNeeded(1_700_000_005_000);

        const snapshot = await repository.getActiveSnapshot();

        expect(snapshot.categories).toHaveLength(9);
        expect(snapshot.categories.map((c) => ({ name: c.name, icon: c.icon }))).toEqual(
            DEFAULT_SYSTEM_CATEGORIES,
        );
        expect(snapshot.categories.every((c) => c.isSystem && c.deletedAt === null)).toBe(true);
        expect(new Set(snapshot.categories.map((c) => c.id)).size).toBe(9);
    });

    it('creates two members, one joint account, two personal accounts and seeds categories in completeOnboarding', async () => {
        const repository = setup();
        const now = 1_700_000_100_000;

        const snapshot = await repository.completeOnboarding(
            {
                jointAccountName: '  Konto wspólne ING ',
                jointAccountHint: ' ...1234 ',
                members: [
                    {
                        name: '  Jan ',
                        colorHex: '#1565C0',
                        personalAccountName: ' mBank Jan ',
                        personalAccountHint: '  ...4820',
                    },
                    {
                        name: ' Ania  ',
                        colorHex: '#AD1457',
                        personalAccountName: ' PKO Ania ',
                        personalAccountHint: '   ',
                    },
                ],
            },
            now,
        );

        expect(snapshot.members).toHaveLength(2);
        expect(snapshot.members[0].name).toBe('Jan');
        expect(snapshot.members[0].roleOrder).toBe(1);
        expect(snapshot.members[1].name).toBe('Ania');
        expect(snapshot.members[1].roleOrder).toBe(2);

        const jointAccount = snapshot.paymentDestinations.find((d) => d.kind === 'JOINT_ACCOUNT');
        const member1Account = snapshot.paymentDestinations.find(
            (d) => d.kind === 'PERSONAL_ACCOUNT' && d.ownerMemberId === snapshot.members[0].id,
        );
        const member2Account = snapshot.paymentDestinations.find(
            (d) => d.kind === 'PERSONAL_ACCOUNT' && d.ownerMemberId === snapshot.members[1].id,
        );

        expect(jointAccount?.name).toBe('Konto wspólne ING');
        expect(jointAccount?.accountNumberOrHint).toBe('...1234');
        expect(jointAccount?.ownerMemberId).toBeNull();
        expect(member1Account?.name).toBe('mBank Jan');
        expect(member1Account?.accountNumberOrHint).toBe('...4820');
        expect(member2Account?.name).toBe('PKO Ania');
        expect(member2Account?.accountNumberOrHint).toBe('');
        expect(snapshot.members[0].defaultPersonalAccountId).toBe(member1Account?.id);
        expect(snapshot.members[1].defaultPersonalAccountId).toBe(member2Account?.id);
        expect(snapshot.categories).toHaveLength(9);
    });

    it('creates 3 members with sequential roleOrder and 4 payment destinations when onboarding 3 members', async () => {
        const repository = setup();
        const snapshot = await repository.completeOnboarding(
            {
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
                        personalAccountHint: '...5555',
                    },
                ],
            },
            1_700_000_200_000,
        );

        expect(snapshot.members).toHaveLength(3);
        expect(snapshot.members.map((m) => m.roleOrder)).toEqual([1, 2, 3]);
        expect(snapshot.members.map((m) => m.name)).toEqual(['Jan', 'Ania', 'Marek']);
        expect(snapshot.paymentDestinations).toHaveLength(4);
        expect(snapshot.paymentDestinations.filter((d) => d.kind === 'JOINT_ACCOUNT')).toHaveLength(
            1,
        );
        expect(
            snapshot.paymentDestinations.filter((d) => d.kind === 'PERSONAL_ACCOUNT'),
        ).toHaveLength(3);
    });

    it('persists updates and excludes soft-deleted payment destinations and categories from active snapshot', async () => {
        const repository = setup();
        const initial = await repository.completeOnboarding(
            {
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
            },
            1_000,
        );

        await repository.saveMember({ ...initial.members[0], name: 'Jan K.', updatedAt: 2_000 });
        await repository.saveMembers([
            { ...initial.members[0], name: 'Jan K.', updatedAt: 2_500 },
            { ...initial.members[1], name: 'Anna', updatedAt: 2_500 },
        ]);

        const payee: PaymentDestination = {
            id: 'payee-1',
            createdAt: 2_000,
            updatedAt: 2_000,
            deletedAt: null,
            name: 'Wspólnota mieszkaniowa',
            kind: 'EXTERNAL_PAYEE',
            ownerMemberId: null,
            accountNumberOrHint: '12 3456',
        };
        const customCategory: Category = {
            id: 'cat-1',
            createdAt: 2_000,
            updatedAt: 2_000,
            deletedAt: null,
            name: 'Zwierzęta',
            icon: 'pets',
            isSystem: false,
        };

        await repository.savePaymentDestination(payee);
        await repository.saveCategory(customCategory);

        await repository.softDeletePaymentDestination(payee.id, 3_000);
        await repository.softDeleteCategory(customCategory.id, 3_500);

        const active = await repository.getActiveSnapshot();

        expect(active.members.map((m) => m.name)).toEqual(['Jan K.', 'Anna']);
        expect(active.paymentDestinations.find((d) => d.id === payee.id)).toBeUndefined();
        expect(active.categories.find((c) => c.id === customCategory.id)).toBeUndefined();

        const storedPayee = await db!.paymentDestinations.get(payee.id);
        const storedCategory = await db!.categories.get(customCategory.id);

        expect(storedPayee?.deletedAt).toBe(3_000);
        expect(storedPayee?.updatedAt).toBe(3_000);
        expect(storedCategory?.deletedAt).toBe(3_500);
        expect(storedCategory?.updatedAt).toBe(3_500);
    });
});
