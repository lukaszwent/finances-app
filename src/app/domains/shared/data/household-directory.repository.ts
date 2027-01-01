import { Category } from './category.model';
import { HouseholdDirectorySnapshot, OnboardingSetupInput } from './household-directory.model';
import { Member } from './member.model';
import { PaymentDestination } from './payment-destination.model';

export abstract class HouseholdDirectoryRepository {
    public abstract seedDefaultCategoriesIfNeeded(now?: number): Promise<void>;
    public abstract getActiveSnapshot(): Promise<HouseholdDirectorySnapshot>;
    public abstract completeOnboarding(
        input: OnboardingSetupInput,
        now?: number,
    ): Promise<HouseholdDirectorySnapshot>;
    public abstract saveMember(member: Member): Promise<void>;
    public abstract saveMembers(members: readonly Member[]): Promise<void>;
    public abstract savePaymentDestination(destination: PaymentDestination): Promise<void>;
    public abstract softDeletePaymentDestination(id: string, deletedAt: number): Promise<void>;
    public abstract saveCategory(category: Category): Promise<void>;
    public abstract softDeleteCategory(id: string, deletedAt: number): Promise<void>;
}
