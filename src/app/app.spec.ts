import { BreakpointObserver, BreakpointState } from '@angular/cdk/layout';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
    ActiveMonthStore,
    CURRENT_DATE_PROVIDER,
} from '@finances-app/shared/data/active-month/active-month.store';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory/household-directory-repository.fake';
import { createOnboardingPayload } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    STORAGE_MANAGER,
    StoragePersistenceService,
} from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { queryRequired } from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { BehaviorSubject } from 'rxjs';
import { afterEach, describe, expect, it, Mock, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { BudgetIncomeRepository } from './domains/budget/data/budget-income.repository';
import { FakeBudgetIncomeRepository } from './domains/budget/data/budget-income/budget-income-repository.fake';
import { ObligationsRepository } from './domains/budget/data/obligations.repository';
import { FakeObligationsRepository } from './domains/budget/data/obligations/obligations-repository.fake';

describe('App', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    async function setup(
        options: { isMobile?: boolean; persisted?: boolean; configured?: boolean } = {},
    ) {
        const breakpoint$: BehaviorSubject<BreakpointState> = new BehaviorSubject<BreakpointState>({
            matches: options.isMobile ?? false,
            breakpoints: {},
        });
        const persistSpy: Mock<() => Promise<boolean>> = vi.fn(
            async (): Promise<boolean> => options.persisted ?? true,
        );
        const householdRepo = new FakeHouseholdDirectoryRepository();

        if (options.configured ?? true) {
            await householdRepo.completeOnboarding(createOnboardingPayload());
        }

        TestBed.configureTestingModule({
            imports: [App],
            providers: [
                provideRouter(routes),
                {
                    provide: BreakpointObserver,
                    useValue: { observe: () => breakpoint$.asObservable() },
                },
                { provide: CURRENT_DATE_PROVIDER, useValue: () => new Date(2026, 11, 17) },
                { provide: HouseholdDirectoryRepository, useValue: householdRepo },
                { provide: BudgetIncomeRepository, useValue: new FakeBudgetIncomeRepository() },
                { provide: ObligationsRepository, useValue: new FakeObligationsRepository() },
                {
                    provide: STORAGE_MANAGER,
                    useValue: {
                        persisted: async () => false,
                        persist: persistSpy,
                    },
                },
            ],
        });

        const storage: StoragePersistenceService = TestBed.inject(StoragePersistenceService);

        await storage.requestPersistence();

        const fixture: ComponentFixture<App> = TestBed.createComponent(App);
        const router: Router = TestBed.inject(Router);
        const monthStore: ActiveMonthStore = TestBed.inject(ActiveMonthStore);

        fixture.detectChanges();
        await fixture.whenStable();

        return { fixture, router, monthStore, breakpoint$, persistSpy };
    }

    it('redirects empty and unknown routes to /dashboard and lazy-loads /tricount', async () => {
        const { fixture, router } = await setup();

        await router.navigateByUrl('');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/dashboard');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pulpit');

        await router.navigateByUrl('/tricount');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/tricount');
        expect((fixture.nativeElement as HTMLElement).textContent).toContain('Rozliczenia');

        await router.navigateByUrl('/nie-istnieje');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/dashboard');
    });

    it('updates ActiveMonthStore when clicking month picker controls', async () => {
        const { fixture, monthStore } = await setup();
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        queryRequired<HTMLButtonElement>(el, 'button[aria-label="Następny miesiąc"]').click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2027-01');

        queryRequired<HTMLButtonElement>(
            el,
            'button[aria-label="Wróć do bieżącego miesiąca"]',
        ).click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2026-12');

        queryRequired<HTMLButtonElement>(el, 'button[aria-label="Poprzedni miesiąc"]').click();
        fixture.detectChanges();
        expect(monthStore.activeMonth()).toBe('2026-11');
    });

    it('switches layout from BreakpointObserver and retries storage persistence from sidebar', async () => {
        const { fixture, breakpoint$, persistSpy } = await setup({
            isMobile: false,
            persisted: false,
        });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('mat-sidenav')).not.toBeNull();
        expect(persistSpy).toHaveBeenCalledTimes(1);

        queryRequired<HTMLButtonElement>(el, 'app-storage-status button').click();
        await fixture.whenStable();
        expect(persistSpy).toHaveBeenCalledTimes(2);

        breakpoint$.next({ matches: true, breakpoints: {} });
        fixture.detectChanges();
        await fixture.whenStable();

        expect(el.querySelector('mat-sidenav')).toBeNull();
        expect(el.querySelector('nav[aria-label="Dolna nawigacja"]')).not.toBeNull();
    });

    it('redirects unconfigured household to fullscreen /onboarding without app-shell for both /dashboard and /settings', async () => {
        const { fixture, router } = await setup({ configured: false });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        await router.navigateByUrl('/dashboard');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/onboarding');
        expect(el.querySelector('app-shell')).toBeNull();

        await router.navigateByUrl('/settings');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/onboarding');
        expect(el.querySelector('app-shell')).toBeNull();
    });

    it('redirects configured household away from /onboarding to /budget and allows /settings with app-shell', async () => {
        const { fixture, router } = await setup({ configured: true });
        const el: HTMLElement = fixture.nativeElement as HTMLElement;

        await router.navigateByUrl('/onboarding');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/budget');

        await router.navigateByUrl('/settings');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(router.url).toBe('/settings');
        expect(el.querySelector('app-shell')).not.toBeNull();
    });
});
