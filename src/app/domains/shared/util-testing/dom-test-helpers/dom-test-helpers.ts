export interface StableFixture {
    detectChanges(): void;
    whenStable(): Promise<unknown>;
}

export function setInputValue(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
}

export async function flushComponentUi(fixture: StableFixture): Promise<void> {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
}

export function queryRequired<T extends Element>(root: ParentNode, selector: string): T {
    const element = root.querySelector<T>(selector);

    if (!element) {
        throw new Error(`Expected element matching selector "${selector}" to exist.`);
    }

    return element;
}

export function normalizeWhitespace(text: string): string {
    return text.replace(/[\u00A0\u202F]/g, ' ').trim();
}
