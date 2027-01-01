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
import { FinancesDatabase } from '@finances-app/shared/data/finances-db/finances.db';
import { StoragePersistenceService } from '@finances-app/shared/data/storage-persistence/storage-persistence.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideRouter(routes),
        provideServiceWorker('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000',
        }),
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
