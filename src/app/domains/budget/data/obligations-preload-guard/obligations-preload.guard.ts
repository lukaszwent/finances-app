import { inject } from '@angular/core';
import { ObligationsStore } from '../obligations/obligations.store';

export function obligationsPreloadGuard(): boolean {
    void inject(ObligationsStore).ensureLoaded();

    return true;
}
