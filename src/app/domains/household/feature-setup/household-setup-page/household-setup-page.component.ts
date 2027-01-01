import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-household-setup-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Dom"
            description="Domownicy, konta płatnicze i kategorie — widok w przygotowaniu."
        />
    `,
})
export class HouseholdSetupPageComponent {}
