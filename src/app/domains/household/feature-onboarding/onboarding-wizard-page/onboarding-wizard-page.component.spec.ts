import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import {
    flushComponentUi,
    queryRequired,
    setInputValue,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OnboardingWizardPageComponent } from './onboarding-wizard-page.component';

class OnboardingWizardPageObject {
    private readonly fixture: ComponentFixture<OnboardingWizardPageComponent>;
    private readonly root: HTMLElement;

    constructor(fixture: ComponentFixture<OnboardingWizardPageComponent>) {
        this.fixture = fixture;
        this.root = fixture.nativeElement as HTMLElement;
    }

    public get text(): string {
        return this.root.textContent ?? '';
    }

    public get stepHeaders(): HTMLElement[] {
        return Array.from(this.root.querySelectorAll<HTMLElement>('mat-step-header'));
    }

    public get step1NextButton(): HTMLButtonElement {
        return queryRequired<HTMLButtonElement>(this.root, 'button[data-testid="step1-next"]');
    }

    public get restoreBackupButton(): HTMLButtonElement {
        return queryRequired<HTMLButtonElement>(
            this.root,
            'button[data-testid="onboarding-restore-backup"]',
        );
    }

    public get jointAccountNameInput(): HTMLInputElement {
        return queryRequired<HTMLInputElement>(
            this.root,
            'input[data-testid="joint-account-name"]',
        );
    }

    public get errorAlert(): Nullable<HTMLElement> {
        return this.root.querySelector<HTMLElement>('[role="alert"]');
    }

    public memberNameInput(index: number): HTMLInputElement {
        return queryRequired<HTMLInputElement>(
            this.root,
            `input[data-testid="member${index}-name"]`,
        );
    }

    public memberAccountNameInput(index: number): HTMLInputElement {
        return queryRequired<HTMLInputElement>(
            this.root,
            `input[data-testid="member${index}-account-name"]`,
        );
    }

    public jointAccountHintInput(): HTMLInputElement {
        return queryRequired<HTMLInputElement>(
            this.root,
            'input[data-testid="joint-account-hint"]',
        );
    }

    public async fillMemberName(index: number, value: string): Promise<void> {
        setInputValue(this.memberNameInput(index), value);
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async selectMemberColor(index: number, paletteIndex: number): Promise<void> {
        const buttons = Array.from(
            this.root.querySelectorAll<HTMLButtonElement>(
                `[data-testid="member${index}-colors"] button`,
            ),
        );
        const target = buttons[paletteIndex];

        if (!target) {
            throw new Error(`Expected color button at index ${paletteIndex} for member ${index}.`);
        }

        target.click();
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async fillPersonalAccountName(index: number, value: string): Promise<void> {
        setInputValue(this.memberAccountNameInput(index), value);
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async fillJointAccountHint(value: string): Promise<void> {
        setInputValue(this.jointAccountHintInput(), value);
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async goToAccountsStep(): Promise<void> {
        this.step1NextButton.click();
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async goToSummaryStep(): Promise<void> {
        queryRequired<HTMLButtonElement>(this.root, 'button[data-testid="step2-next"]').click();
        this.fixture.detectChanges();
        await this.fixture.whenStable();
    }

    public async submit(): Promise<void> {
        queryRequired<HTMLButtonElement>(
            this.root,
            'button[data-testid="onboarding-submit"]',
        ).click();
        await flushComponentUi(this.fixture);
    }
}

describe('OnboardingWizardPageComponent', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup() {
        const repo = new FakeHouseholdDirectoryRepository();

        TestBed.configureTestingModule({
            imports: [OnboardingWizardPageComponent],
            providers: [
                provideRouter([{ path: 'budget', component: OnboardingWizardPageComponent }]),
                { provide: HouseholdDirectoryRepository, useValue: repo },
            ],
        });

        const fixture: ComponentFixture<OnboardingWizardPageComponent> = TestBed.createComponent(
            OnboardingWizardPageComponent,
        );
        const store = TestBed.inject(HouseholdDirectoryStore);
        const router = TestBed.inject(Router);
        const page = new OnboardingWizardPageObject(fixture);

        await store.ensureLoaded();
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, page, store, router };
    }

    it('renders 3 steps and prevents advancing while partner names are blank', async () => {
        const { page } = await setup();

        expect(page.stepHeaders).toHaveLength(3);
        expect(page.text).toContain('Domownicy');
        expect(page.text).toContain('Konta płatnicze');
        expect(page.text).toContain('Podsumowanie');
        expect(page.step1NextButton.disabled).toBe(true);
        expect(page.restoreBackupButton.disabled).toBe(true);
    });

    it('auto-populates personal account names from partner names without overwriting manually edited ones', async () => {
        const { page } = await setup();

        await page.fillMemberName(1, 'Jan');
        await page.fillMemberName(2, 'Ania');
        await page.goToAccountsStep();

        expect(page.jointAccountNameInput.value).toBe('Konto wspólne');
        expect(page.memberAccountNameInput(1).value).toBe('Konto osobiste – Jan');
        expect(page.memberAccountNameInput(2).value).toBe('Konto osobiste – Ania');

        await page.fillPersonalAccountName(1, 'mBank Jan');
        await page.fillMemberName(1, 'Jan K.');
        await page.fillMemberName(2, 'Anna');

        expect(page.memberAccountNameInput(1).value).toBe('mBank Jan');
        expect(page.memberAccountNameInput(2).value).toBe('Konto osobiste – Anna');
    });

    it('saves household configuration and navigates to /budget on submit', async () => {
        const { page, store, router } = await setup();

        await page.fillMemberName(1, 'Jan K.');
        await page.fillMemberName(2, 'Anna');
        await page.selectMemberColor(2, 2);
        await page.goToAccountsStep();
        await page.fillPersonalAccountName(1, 'mBank Jan');
        await page.fillJointAccountHint('...4820');
        await page.goToSummaryStep();

        expect(page.text).toContain('Jan K.');
        expect(page.text).toContain('mBank Jan');
        expect(page.text).toContain('...4820');

        await page.submit();

        expect(store.isConfigured()).toBe(true);
        expect(store.members()[0].name).toBe('Jan K.');
        expect(store.members()[1].name).toBe('Anna');
        expect(store.members()[1].colorHex).toBe(MEMBER_COLOR_PALETTE[2].hex);
        expect(store.personalAccounts().map((account) => account.name)).toEqual([
            'mBank Jan',
            'Konto osobiste – Anna',
        ]);
        expect(store.jointAccounts()[0].accountNumberOrHint).toBe('...4820');
        expect(router.url).toBe('/budget');
    });

    it('shows an error alert and stays on the wizard when saving fails', async () => {
        const { page, store, router } = await setup();

        vi.spyOn(store, 'completeOnboarding').mockRejectedValueOnce(
            new Error('Nie udało się zapisać konfiguracji.'),
        );

        await page.fillMemberName(1, 'Jan');
        await page.fillMemberName(2, 'Ania');
        await page.goToAccountsStep();
        await page.goToSummaryStep();
        await page.submit();

        expect(page.errorAlert?.textContent).toContain('Nie udało się zapisać konfiguracji.');
        expect(store.isConfigured()).toBe(false);
        expect(router.url).not.toBe('/budget');
    });
});
