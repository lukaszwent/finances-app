import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-dashboard-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Pulpit"
            description="Podsumowanie finansów i analityka — widok w przygotowaniu."
        />
    `,
})
export class DashboardPageComponent {}
