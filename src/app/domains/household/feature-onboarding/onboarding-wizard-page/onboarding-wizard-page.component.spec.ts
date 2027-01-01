import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { HouseholdDirectoryStore } from '@finances-app/shared/data/household-directory/household-directory.store';
import { MEMBER_COLOR_PALETTE } from '@finances-app/shared/data/member.model';
import { describe, expect, it } from 'vitest';
import { OnboardingWizardPageComponent } from './onboarding-wizard-page.component';

function setInputValue(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
}

describe('OnboardingWizardPageComponent', () => {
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

        await store.ensureLoaded();
        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, store, repo, router };
    }

    it('renders 3 steps and prevents advancing while partner names are blank', async () => {
        const { fixture } = await setup();
        const el = fixture.nativeElement as HTMLElement;
        const stepHeaders = Array.from(el.querySelectorAll('mat-step-header'));

        expect(stepHeaders).toHaveLength(3);
        expect(el.textContent).toContain('Domownicy');
        expect(el.textContent).toContain('Konta płatnicze');
        expect(el.textContent).toContain('Podsumowanie');

        const nextBtn = el.querySelector<HTMLButtonElement>('button[data-testid="step1-next"]');
        const restoreBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="onboarding-restore-backup"]',
        );

        expect(nextBtn?.disabled).toBe(true);
        expect(restoreBtn).not.toBeNull();
        expect(restoreBtn?.disabled).toBe(true);
    });

    it('auto-populates personal account names from partner names until manually edited, then saves and navigates to /budget', async () => {
        const { fixture, store, router } = await setup();
        const el = fixture.nativeElement as HTMLElement;

        const name1 = el.querySelector<HTMLInputElement>('input[data-testid="member1-name"]');
        const name2 = el.querySelector<HTMLInputElement>('input[data-testid="member2-name"]');

        expect(name1).not.toBeNull();
        expect(name2).not.toBeNull();

        setInputValue(name1!, 'Jan');
        setInputValue(name2!, 'Ania');
        fixture.detectChanges();
        await fixture.whenStable();

        const member2ColorBtns = Array.from(
            el.querySelectorAll<HTMLButtonElement>('[data-testid="member2-colors"] button'),
        );

        member2ColorBtns[2]?.click();
        fixture.detectChanges();

        const step1Next = el.querySelector<HTMLButtonElement>('button[data-testid="step1-next"]');

        expect(step1Next?.disabled).toBe(false);
        step1Next?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        const jointName = el.querySelector<HTMLInputElement>(
            'input[data-testid="joint-account-name"]',
        );
        const member1Account = el.querySelector<HTMLInputElement>(
            'input[data-testid="member1-account-name"]',
        );
        const member2Account = el.querySelector<HTMLInputElement>(
            'input[data-testid="member2-account-name"]',
        );
        const jointHint = el.querySelector<HTMLInputElement>(
            'input[data-testid="joint-account-hint"]',
        );

        expect(jointName?.value).toBe('Konto wspólne');
        expect(member1Account?.value).toBe('Konto osobiste – Jan');
        expect(member2Account?.value).toBe('Konto osobiste – Ania');

        setInputValue(member1Account!, 'mBank Jan');
        setInputValue(jointHint!, '...4820');
        fixture.detectChanges();

        // Changing partner 1 name should NOT overwrite manually edited account 1 name,
        // while still updating untouched account 2 name if partner 2 name changes.
        setInputValue(name1!, 'Jan K.');
        setInputValue(name2!, 'Anna');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(member1Account?.value).toBe('mBank Jan');
        expect(member2Account?.value).toBe('Konto osobiste – Anna');

        const step2Next = el.querySelector<HTMLButtonElement>('button[data-testid="step2-next"]');

        step2Next?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(el.textContent).toContain('Jan K.');
        expect(el.textContent).toContain('mBank Jan');
        expect(el.textContent).toContain('...4820');

        const finishBtn = el.querySelector<HTMLButtonElement>(
            'button[data-testid="onboarding-submit"]',
        );

        finishBtn?.click();
        await fixture.whenStable();

        expect(store.isConfigured()).toBe(true);
        expect(store.members()[0].name).toBe('Jan K.');
        expect(store.members()[1].name).toBe('Anna');
        expect(store.members()[1].colorHex).toBe(MEMBER_COLOR_PALETTE[2].hex);
        expect(store.personalAccounts().map((a) => a.name)).toEqual([
            'mBank Jan',
            'Konto osobiste – Anna',
        ]);
        expect(store.jointAccounts()[0].accountNumberOrHint).toBe('...4820');
        expect(router.url).toBe('/budget');
    });
});
