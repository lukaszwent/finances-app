import { Component, input } from '@angular/core';

@Component({
    selector: 'app-placeholder-page',
    templateUrl: './placeholder-page.component.html',
    styleUrl: './placeholder-page.component.scss',
})
export class PlaceholderPageComponent {
    public readonly heading = input.required<string>();
    public readonly description = input.required<string>();
}
