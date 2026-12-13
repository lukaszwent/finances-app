import {
    ApplicationConfig,
    inject,
    isDevMode,
    provideAppInitializer,
    provideBrowserGlobalErrorListeners,
} from '@angular/core';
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
            const storagePersistence = inject(StoragePersistenceService);
            const database = inject(FinancesDatabase);

            void storagePersistence.requestPersistence();
            void database.open().catch(() => undefined);
        }),
    ],
};
