import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { HouseholdDirectoryRepository } from '../household-directory.repository';
import { FakeHouseholdDirectoryRepository } from '../household-directory/household-directory-repository.fake';
import {
    householdConfiguredGuard,
    householdNotConfiguredGuard,
} from './household-configured.guard';

describe('household route guards', () => {
    async function setup(configured: boolean) {
        const repo = new FakeHouseholdDirectoryRepository();

        if (configured) {
            await repo.completeOnboarding({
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
        }

        TestBed.configureTestingModule({
            providers: [
                provideRouter([]),
                { provide: HouseholdDirectoryRepository, useValue: repo },
            ],
        });

        const router = TestBed.inject(Router);

        return { router };
    }

    it('redirects to /onboarding from householdConfiguredGuard when unconfigured', async () => {
        const { router } = await setup(false);

        const result = await TestBed.runInInjectionContext(() => householdConfiguredGuard());

        expect(result instanceof UrlTree).toBe(true);
        expect(result instanceof UrlTree ? router.serializeUrl(result) : null).toBe('/onboarding');
    });

    it('allows access in householdConfiguredGuard when configured', async () => {
        await setup(true);

        const result = await TestBed.runInInjectionContext(() => householdConfiguredGuard());

        expect(result).toBe(true);
    });

    it('allows access to /onboarding in householdNotConfiguredGuard when unconfigured', async () => {
        await setup(false);

        const result = await TestBed.runInInjectionContext(() => householdNotConfiguredGuard());

        expect(result).toBe(true);
    });

    it('redirects to /budget from householdNotConfiguredGuard when configured', async () => {
        const { router } = await setup(true);

        const result = await TestBed.runInInjectionContext(() => householdNotConfiguredGuard());

        expect(result instanceof UrlTree).toBe(true);
        expect(result instanceof UrlTree ? router.serializeUrl(result) : null).toBe('/budget');
    });
});
