import { inject } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import { HouseholdDirectoryStore } from '../household-directory/household-directory.store';

export async function householdConfiguredGuard(): Promise<boolean | UrlTree> {
    const store = inject(HouseholdDirectoryStore);
    const router = inject(Router);

    await store.ensureLoaded();

    if (store.isConfigured()) {
        return true;
    }

    return router.createUrlTree(['/onboarding']);
}

export async function householdNotConfiguredGuard(): Promise<boolean | UrlTree> {
    const store = inject(HouseholdDirectoryStore);
    const router = inject(Router);

    await store.ensureLoaded();

    if (!store.isConfigured()) {
        return true;
    }

    return router.createUrlTree(['/budget']);
}
