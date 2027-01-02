import { computed, inject, Service, signal } from '@angular/core';
import { Nullable } from '../../util-types/nullability.types';
import { CURRENT_DATE_PROVIDER } from '../active-month/active-month.store';
import { Category, SaveCategoryInput } from '../category.model';
import { createEntityMeta } from '../create-entity-meta/create-entity-meta';
import {
    HouseholdDirectorySnapshot,
    HouseholdDirectoryState,
    OnboardingSetupInput,
} from '../household-directory.model';
import { HouseholdDirectoryRepository } from '../household-directory.repository';
import { Member, MIN_HOUSEHOLD_MEMBERS, UpdateMemberInput } from '../member.model';
import { PaymentDestination, SavePaymentDestinationInput } from '../payment-destination.model';

@Service()
export class HouseholdDirectoryStore {
    private readonly repository = inject(HouseholdDirectoryRepository);
    private readonly getNow = inject(CURRENT_DATE_PROVIDER);

    private readonly _state = signal<HouseholdDirectoryState>({ status: 'idle' });
    private readonly _members = signal<readonly Member[]>([]);
    private readonly _paymentDestinations = signal<readonly PaymentDestination[]>([]);
    private readonly _categories = signal<readonly Category[]>([]);
    private inFlightLoad: Nullable<Promise<void>> = null;

    public readonly state = this._state.asReadonly();
    public readonly members = this._members.asReadonly();
    public readonly paymentDestinations = this._paymentDestinations.asReadonly();
    public readonly categories = this._categories.asReadonly();

    public readonly personalAccounts = computed(() =>
        this._paymentDestinations().filter(
            (destination) => destination.kind === 'PERSONAL_ACCOUNT',
        ),
    );
    public readonly jointAccounts = computed(() =>
        this._paymentDestinations().filter((destination) => destination.kind === 'JOINT_ACCOUNT'),
    );
    public readonly externalPayees = computed(() =>
        this._paymentDestinations().filter((destination) => destination.kind === 'EXTERNAL_PAYEE'),
    );
    public readonly isConfigured = computed(() => this.hasMinimumActiveMembers());

    public async ensureLoaded(): Promise<void> {
        if (this._state().status === 'success') {
            return;
        }

        if (this.inFlightLoad) {
            return this.inFlightLoad;
        }

        return this.reload();
    }

    public async reload(): Promise<void> {
        if (this.inFlightLoad) {
            return this.inFlightLoad;
        }

        this._state.set({ status: 'loading' });

        const loadPromise = this.performLoad();

        this.inFlightLoad = loadPromise;

        try {
            await loadPromise;
        } finally {
            if (this.inFlightLoad === loadPromise) {
                this.inFlightLoad = null;
            }
        }
    }

    public async completeOnboarding(input: OnboardingSetupInput): Promise<void> {
        const normalized = this.normalizeOnboardingInput(input);
        const snapshot = await this.repository.completeOnboarding(
            normalized,
            this.getNow().getTime(),
        );

        this.applySnapshot(snapshot);
        this._state.set({ status: 'success' });
    }

    public async updateMembers(updates: readonly UpdateMemberInput[]): Promise<void> {
        const currentMembers = this._members();
        const now = this.getNow().getTime();
        const updatedMembers: Member[] = updates.map((update) => {
            const existing = currentMembers.find((member) => member.id === update.id);

            if (!existing) {
                throw new Error('Nie znaleziono domownika.');
            }

            return {
                ...existing,
                name: this.requireNonEmpty(update.name, 'Imię domownika nie może być puste.'),
                colorHex: update.colorHex,
                defaultPersonalAccountId:
                    update.defaultPersonalAccountId !== undefined
                        ? update.defaultPersonalAccountId
                        : existing.defaultPersonalAccountId,
                updatedAt: now,
            };
        });

        await this.repository.saveMembers(updatedMembers);
        await this.refreshSnapshot();
    }

    public async savePaymentDestination(
        input: SavePaymentDestinationInput,
    ): Promise<PaymentDestination> {
        const name = this.requireNonEmpty(input.name, 'Nazwa konta lub odbiorcy jest wymagana.');
        const now = this.getNow().getTime();
        const ownerMemberId = input.kind === 'PERSONAL_ACCOUNT' ? input.ownerMemberId : null;

        if (input.kind === 'PERSONAL_ACCOUNT' && !ownerMemberId) {
            throw new Error('Wybierz właściciela konta osobistego.');
        }

        const existing = input.id
            ? this._paymentDestinations().find((item) => item.id === input.id)
            : undefined;
        const destination: PaymentDestination = existing
            ? {
                  ...existing,
                  name,
                  kind: input.kind,
                  ownerMemberId,
                  accountNumberOrHint: input.accountNumberOrHint.trim(),
                  updatedAt: now,
              }
            : {
                  ...createEntityMeta(now),
                  name,
                  kind: input.kind,
                  ownerMemberId,
                  accountNumberOrHint: input.accountNumberOrHint.trim(),
              };

        await this.repository.savePaymentDestination(destination);

        if (!existing && destination.kind === 'PERSONAL_ACCOUNT' && ownerMemberId) {
            await this.assignDefaultPersonalAccountIfMissing(ownerMemberId, destination.id, now);
        }

        await this.refreshSnapshot();

        return destination;
    }

    public async deletePaymentDestination(id: string): Promise<void> {
        const target = this._paymentDestinations().find((item) => item.id === id);

        if (!target) {
            throw new Error('Nie znaleziono konta lub odbiorcy.');
        }

        if (target.kind === 'JOINT_ACCOUNT' && this.jointAccounts().length <= 1) {
            throw new Error('Musi pozostać co najmniej jedno konto wspólne.');
        }

        const now = this.getNow().getTime();

        await this.reassignDefaultPersonalAccountBeforeDelete(target, now);
        await this.repository.softDeletePaymentDestination(target.id, now);
        await this.refreshSnapshot();
    }

    public async saveCategory(input: SaveCategoryInput): Promise<Category> {
        const name = this.requireNonEmpty(input.name, 'Nazwa kategorii jest wymagana.');
        const icon = this.requireNonEmpty(input.icon, 'Wybierz ikonę kategorii.');

        this.assertUniqueCategoryName(name, input.id);

        const now = this.getNow().getTime();
        const existing = input.id
            ? this._categories().find((category) => category.id === input.id)
            : undefined;
        const category: Category = existing
            ? {
                  ...existing,
                  name,
                  icon,
                  updatedAt: now,
              }
            : {
                  ...createEntityMeta(now),
                  name,
                  icon,
                  isSystem: false,
              };

        await this.repository.saveCategory(category);
        await this.refreshSnapshot();

        return category;
    }

    public async deleteCategory(id: string): Promise<void> {
        const target = this._categories().find((category) => category.id === id);

        if (!target) {
            throw new Error('Nie znaleziono kategorii.');
        }

        if (target.isSystem) {
            throw new Error('Nie można usunąć kategorii systemowej.');
        }

        await this.repository.softDeleteCategory(target.id, this.getNow().getTime());
        await this.refreshSnapshot();
    }

    private hasMinimumActiveMembers(): boolean {
        return this._members().length >= MIN_HOUSEHOLD_MEMBERS;
    }

    private normalizeOnboardingInput(input: OnboardingSetupInput): OnboardingSetupInput {
        if (input.members.length < MIN_HOUSEHOLD_MEMBERS) {
            throw new Error('Dodaj co najmniej dwóch domowników.');
        }

        const jointAccountName = this.requireNonEmpty(
            input.jointAccountName,
            'Podaj nazwę konta wspólnego.',
        );
        const members = input.members.map((member, index) => {
            const ordinal = index + 1;

            return {
                name: this.requireNonEmpty(member.name, `Podaj imię osoby ${ordinal}.`),
                colorHex: member.colorHex,
                personalAccountName: this.requireNonEmpty(
                    member.personalAccountName,
                    `Podaj nazwę konta osobistego osoby ${ordinal}.`,
                ),
                personalAccountHint: member.personalAccountHint.trim(),
            };
        });

        return {
            members,
            jointAccountName,
            jointAccountHint: input.jointAccountHint.trim(),
        };
    }

    private async assignDefaultPersonalAccountIfMissing(
        ownerMemberId: string,
        destinationId: string,
        now: number,
    ): Promise<void> {
        const owner = this._members().find((member) => member.id === ownerMemberId);

        if (owner && owner.defaultPersonalAccountId === null) {
            await this.repository.saveMember({
                ...owner,
                defaultPersonalAccountId: destinationId,
                updatedAt: now,
            });
        }
    }

    private async reassignDefaultPersonalAccountBeforeDelete(
        target: PaymentDestination,
        now: number,
    ): Promise<void> {
        if (target.kind !== 'PERSONAL_ACCOUNT' || !target.ownerMemberId) {
            return;
        }

        const owner = this._members().find((member) => member.id === target.ownerMemberId);

        if (!owner || owner.defaultPersonalAccountId !== target.id) {
            return;
        }

        const replacement = this._paymentDestinations().find(
            (item) =>
                item.id !== target.id &&
                item.kind === 'PERSONAL_ACCOUNT' &&
                item.ownerMemberId === owner.id,
        );

        await this.repository.saveMember({
            ...owner,
            defaultPersonalAccountId: replacement ? replacement.id : null,
            updatedAt: now,
        });
    }

    private assertUniqueCategoryName(name: string, excludeId?: string): void {
        const normalizedName = name.toLocaleLowerCase('pl-PL');
        const duplicate = this._categories().find(
            (category) =>
                category.id !== excludeId &&
                category.name.trim().toLocaleLowerCase('pl-PL') === normalizedName,
        );

        if (duplicate) {
            throw new Error('Kategoria o tej nazwie już istnieje.');
        }
    }

    private requireNonEmpty(value: string, message: string): string {
        const trimmed = value.trim();

        if (!trimmed) {
            throw new Error(message);
        }

        return trimmed;
    }

    private async refreshSnapshot(): Promise<void> {
        const snapshot = await this.repository.getActiveSnapshot();

        this.applySnapshot(snapshot);
        this._state.set({ status: 'success' });
    }

    private async performLoad(): Promise<void> {
        try {
            const now = this.getNow().getTime();

            await this.repository.seedDefaultCategoriesIfNeeded(now);

            const snapshot = await this.repository.getActiveSnapshot();

            this.applySnapshot(snapshot);
            this._state.set({ status: 'success' });
        } catch (error: unknown) {
            const message =
                error instanceof Error ? error.message : 'Nie udało się wczytać danych domu.';

            this._state.set({ status: 'error', message });
        }
    }

    private applySnapshot(snapshot: HouseholdDirectorySnapshot): void {
        this._members.set(snapshot.members);
        this._paymentDestinations.set(snapshot.paymentDestinations);
        this._categories.set(snapshot.categories);
    }
}
