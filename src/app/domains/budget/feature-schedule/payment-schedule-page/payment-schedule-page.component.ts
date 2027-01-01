import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-payment-schedule-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Harmonogram"
            description="Terminy płatności — co, gdzie i do kiedy — widok w przygotowaniu."
        />
    `,
})
export class PaymentSchedulePageComponent {}
