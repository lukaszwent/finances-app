import { Component, computed, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { StoragePersistenceState } from '../../data/storage-persistence.model';
import { StorageStatusViewModel } from '../storage-status.types';

@Component({
    selector: 'app-storage-status',
    imports: [MatButton, MatIcon],
    templateUrl: './storage-status.component.html',
    styleUrl: './storage-status.component.scss',
})
export class StorageStatusComponent {
    public readonly storageState = input.required<StoragePersistenceState>();
    public readonly retry = output<void>();

    protected readonly viewModel = computed(() => this.resolveViewModel());

    private resolveViewModel(): StorageStatusViewModel {
        const state = this.storageState();

        switch (state.status) {
            case 'idle':
                return {
                    icon: 'hourglass_empty',
                    label: 'Sprawdzanie zapisu…',
                    tone: 'default',
                    retryable: false,
                };
            case 'loading':
                return {
                    icon: 'sync',
                    label: 'Sprawdzanie zapisu…',
                    tone: 'default',
                    retryable: false,
                };
            case 'error':
                return {
                    icon: 'error',
                    label: 'Błąd zapisu — ponów',
                    tone: 'warn',
                    retryable: true,
                };
            case 'success':
                if (state.persisted) {
                    return {
                        icon: 'verified_user',
                        label: 'Zapis trwały aktywny',
                        tone: 'ok',
                        retryable: false,
                    };
                }

                if (!state.supported) {
                    return {
                        icon: 'info',
                        label: 'Brak wsparcia trwałego zapisu',
                        tone: 'default',
                        retryable: false,
                    };
                }

                return {
                    icon: 'warning',
                    label: 'Zapis tymczasowy — ponów',
                    tone: 'warn',
                    retryable: true,
                };
        }
    }
}
