import { Component } from '@angular/core';
import { PlaceholderPageComponent } from '@finances-app/shared/ui-placeholder-page/placeholder-page/placeholder-page.component';

@Component({
    selector: 'app-settings-page',
    imports: [PlaceholderPageComponent],
    template: `
        <app-placeholder-page
            heading="Ustawienia"
            description="Kopia zapasowa JSON, motyw i status zapisu pojawią się w kolejnym etapie."
        />
    `,
})
export class SettingsPageComponent {}
