import {
    ApplicationConfig,
    inject,
    isDevMode,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MatIconRegistry } from '@angular/material/icon';
import { provideRouter } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { DexieHouseholdDirectoryRepository } from '@finances-app/shared/data/dexie-household-directory/dexie-household-directory.repository';
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { HouseholdDirectoryRepository } from '@finances-app/shared/data/household-directory.repository';
import { StoragePersistenceService } from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { routes } from './app.routes';
import { BudgetIncomeRepository } from './domains/budget/data/budget-income.repository';
import { DexieBudgetIncomeRepository } from './domains/budget/data/dexie-budget-income/dexie-budget-income.repository';
import { DexieObligationsRepository } from './domains/budget/data/dexie-obligations/dexie-obligations.repository';
import { ObligationsRepository } from './domains/budget/data/obligations.repository';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        provideServiceWorker('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000',
        }),
        { provide: HouseholdDirectoryRepository, useExisting: DexieHouseholdDirectoryRepository },
        { provide: BudgetIncomeRepository, useExisting: DexieBudgetIncomeRepository },
        { provide: ObligationsRepository, useExisting: DexieObligationsRepository },
        provideAppInitializer(() => {
            const iconRegistry: MatIconRegistry = inject(MatIconRegistry);
            const storagePersistence: StoragePersistenceService = inject(StoragePersistenceService);
            const database: FinancesDatabase = inject(FinancesDatabase);

            iconRegistry.setDefaultFontSetClass('material-symbols-outlined');
            void storagePersistence.requestPersistence();
            void database.open().catch(() => undefined);
        }),
    ],
};
