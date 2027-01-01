import { inject, Service } from '@angular/core';
import { Category } from '../category.model';
import { FinancesDatabase } from '../finances-db/finances.db';
import {
    buildActiveSnapshot,
    buildDefaultSystemCategories,
    buildOnboardingEntities,
} from '../household-directory-builders';
import { HouseholdDirectorySnapshot, OnboardingSetupInput } from '../household-directory.model';
import { HouseholdDirectoryRepository } from '../household-directory.repository';
import { Member } from '../member.model';
import { PaymentDestination } from '../payment-destination.model';

@Service()
export class DexieHouseholdDirectoryRepository extends HouseholdDirectoryRepository {
    private readonly db = inject(FinancesDatabase);

    public async seedDefaultCategoriesIfNeeded(now = Date.now()): Promise<void> {
        await this.db.transaction('rw', this.db.categories, async () => {
            const existingCount = await this.db.categories.count();

            if (existingCount > 0) {
                return;
            }

            await this.db.categories.bulkAdd(buildDefaultSystemCategories(now));
        });
    }

    public async getActiveSnapshot(): Promise<HouseholdDirectorySnapshot> {
        const [members, paymentDestinations, categories] = await Promise.all([
            this.db.members.toArray(),
            this.db.paymentDestinations.toArray(),
            this.db.categories.toArray(),
        ]);

        return buildActiveSnapshot(members, paymentDestinations, categories);
    }

    public async completeOnboarding(
        input: OnboardingSetupInput,
        now = Date.now(),
    ): Promise<HouseholdDirectorySnapshot> {
        const { members, paymentDestinations } = buildOnboardingEntities(input, now);

        await this.db.transaction(
            'rw',
            this.db.members,
            this.db.paymentDestinations,
            this.db.categories,
            async () => {
                await this.db.members.bulkAdd(members);
                await this.db.paymentDestinations.bulkAdd(paymentDestinations);
                await this.seedDefaultCategoriesIfNeeded(now);
            },
        );

        return this.getActiveSnapshot();
    }

    public async saveMember(member: Member): Promise<void> {
        await this.db.members.put(member);
    }

    public async saveMembers(members: readonly Member[]): Promise<void> {
        await this.db.members.bulkPut([...members]);
    }

    public async savePaymentDestination(destination: PaymentDestination): Promise<void> {
        await this.db.paymentDestinations.put(destination);
    }

    public async softDeletePaymentDestination(id: string, deletedAt: number): Promise<void> {
        await this.db.paymentDestinations.update(id, {
            deletedAt,
            updatedAt: deletedAt,
        });
    }

    public async saveCategory(category: Category): Promise<void> {
        await this.db.categories.put(category);
    }

    public async softDeleteCategory(id: string, deletedAt: number): Promise<void> {
        await this.db.categories.update(id, {
            deletedAt,
            updatedAt: deletedAt,
        });
    }
}
