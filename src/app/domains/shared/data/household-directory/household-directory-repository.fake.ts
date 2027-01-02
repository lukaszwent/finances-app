import { Nullable } from '../../util-types/nullability.types';
import { Category } from '../category.model';
import {
    buildActiveSnapshot,
    buildDefaultSystemCategories,
    buildOnboardingEntities,
} from '../household-directory-builders';
import { HouseholdDirectorySnapshot, OnboardingSetupInput } from '../household-directory.model';
import { HouseholdDirectoryRepository } from '../household-directory.repository';
import { Member } from '../member.model';
import { PaymentDestination } from '../payment-destination.model';

export class FakeHouseholdDirectoryRepository extends HouseholdDirectoryRepository {
    public members: Member[] = [];
    public paymentDestinations: PaymentDestination[] = [];
    public categories: Category[] = [];
    public failNextLoadWith: Nullable<Error> = null;
    public seedCalls = 0;

    public async seedDefaultCategoriesIfNeeded(now = Date.now()): Promise<void> {
        this.seedCalls += 1;

        if (this.categories.length > 0) {
            return;
        }

        this.categories = buildDefaultSystemCategories(now);
    }

    public async getActiveSnapshot(): Promise<HouseholdDirectorySnapshot> {
        if (this.failNextLoadWith) {
            const error = this.failNextLoadWith;

            this.failNextLoadWith = null;
            throw error;
        }

        return buildActiveSnapshot(this.members, this.paymentDestinations, this.categories);
    }

    public async completeOnboarding(
        input: OnboardingSetupInput,
        now = Date.now(),
    ): Promise<HouseholdDirectorySnapshot> {
        const { members, paymentDestinations } = buildOnboardingEntities(input, now);

        this.members = members;
        this.paymentDestinations = paymentDestinations;
        await this.seedDefaultCategoriesIfNeeded(now);

        return this.getActiveSnapshot();
    }

    public async saveMember(member: Member): Promise<void> {
        const index = this.members.findIndex((item) => item.id === member.id);

        if (index >= 0) {
            this.members[index] = { ...member };
        } else {
            this.members.push({ ...member });
        }
    }

    public async saveMembers(members: readonly Member[]): Promise<void> {
        for (const member of members) {
            await this.saveMember(member);
        }
    }

    public async savePaymentDestination(destination: PaymentDestination): Promise<void> {
        const index = this.paymentDestinations.findIndex((item) => item.id === destination.id);

        if (index >= 0) {
            this.paymentDestinations[index] = { ...destination };
        } else {
            this.paymentDestinations.push({ ...destination });
        }
    }

    public async softDeletePaymentDestination(id: string, deletedAt: number): Promise<void> {
        this.paymentDestinations = this.paymentDestinations.map((item) =>
            item.id === id ? { ...item, deletedAt, updatedAt: deletedAt } : item,
        );
    }

    public async saveCategory(category: Category): Promise<void> {
        const index = this.categories.findIndex((item) => item.id === category.id);

        if (index >= 0) {
            this.categories[index] = { ...category };
        } else {
            this.categories.push({ ...category });
        }
    }

    public async softDeleteCategory(id: string, deletedAt: number): Promise<void> {
        this.categories = this.categories.map((item) =>
            item.id === id ? { ...item, deletedAt, updatedAt: deletedAt } : item,
        );
    }
}
