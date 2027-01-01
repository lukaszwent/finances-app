import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
    Member,
    MEMBER_COLOR_PALETTE,
    UpdateMemberInput,
} from '@finances-app/shared/data/member.model';
import { describe, expect, it } from 'vitest';
import { MemberFormComponent } from './member-form.component';

const MEMBERS_FIXTURE: readonly Member[] = [
    {
        id: 'm1',
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        name: 'Jan',
        colorHex: MEMBER_COLOR_PALETTE[0].hex,
        roleOrder: 1,
        defaultPersonalAccountId: 'a1',
    },
    {
        id: 'm2',
        createdAt: 2,
        updatedAt: 2,
        deletedAt: null,
        name: 'Ania',
        colorHex: MEMBER_COLOR_PALETTE[1].hex,
        roleOrder: 2,
        defaultPersonalAccountId: 'a2',
    },
];

describe('MemberFormComponent', () => {
    async function setup(members: readonly Member[] = MEMBERS_FIXTURE) {
        const fixture: ComponentFixture<MemberFormComponent> =
            TestBed.createComponent(MemberFormComponent);

        fixture.componentRef.setInput('members', members);
        fixture.detectChanges();
        await fixture.whenStable();

        return fixture;
    }

    it('renders both members and disables save until a change is made and valid', async () => {
        const fixture = await setup();
        const el = fixture.nativeElement as HTMLElement;
        const name1 = el.querySelector<HTMLInputElement>('input[data-testid="edit-member1-name"]');
        const saveBtn = el.querySelector<HTMLButtonElement>('button[data-testid="save-members"]');

        expect(name1?.value).toBe('Jan');
        expect(saveBtn?.disabled).toBe(true);

        name1!.value = '   ';
        name1!.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        await fixture.whenStable();

        expect(saveBtn?.disabled).toBe(true);
    });

    it('emits updated members when name and color swatch are changed', async () => {
        const fixture = await setup();
        const el = fixture.nativeElement as HTMLElement;
        let emitted: readonly UpdateMemberInput[] | null = null;

        fixture.componentInstance.saveMembers.subscribe((value) => {
            emitted = value;
        });

        const name1 = el.querySelector<HTMLInputElement>('input[data-testid="edit-member1-name"]');
        const color2Buttons = Array.from(
            el.querySelectorAll<HTMLButtonElement>('[data-testid="edit-member2-colors"] button'),
        );

        name1!.value = 'Jan K.';
        name1!.dispatchEvent(new Event('input'));
        color2Buttons[3]?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        const saveBtn = el.querySelector<HTMLButtonElement>('button[data-testid="save-members"]');

        expect(saveBtn?.disabled).toBe(false);
        saveBtn?.click();

        expect(emitted).toEqual([
            { id: 'm1', name: 'Jan K.', colorHex: MEMBER_COLOR_PALETTE[0].hex },
            { id: 'm2', name: 'Ania', colorHex: MEMBER_COLOR_PALETTE[3].hex },
        ]);
    });

    it('renders and emits updates for 3 members dynamically', async () => {
        const threeMembers: readonly Member[] = [
            ...MEMBERS_FIXTURE,
            {
                id: 'm3',
                createdAt: 3,
                updatedAt: 3,
                deletedAt: null,
                name: 'Marek',
                colorHex: MEMBER_COLOR_PALETTE[2].hex,
                roleOrder: 3,
                defaultPersonalAccountId: 'a3',
            },
        ];
        const fixture = await setup(threeMembers);
        const el = fixture.nativeElement as HTMLElement;
        let emitted: readonly UpdateMemberInput[] | null = null;

        fixture.componentInstance.saveMembers.subscribe((value) => {
            emitted = value;
        });

        const name3 = el.querySelector<HTMLInputElement>('input[data-testid="edit-member3-name"]');

        expect(name3?.value).toBe('Marek');
        name3!.value = 'Marek K.';
        name3!.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        await fixture.whenStable();

        el.querySelector<HTMLButtonElement>('button[data-testid="save-members"]')?.click();

        expect(emitted).toEqual([
            { id: 'm1', name: 'Jan', colorHex: MEMBER_COLOR_PALETTE[0].hex },
            { id: 'm2', name: 'Ania', colorHex: MEMBER_COLOR_PALETTE[1].hex },
            { id: 'm3', name: 'Marek K.', colorHex: MEMBER_COLOR_PALETTE[2].hex },
        ]);
    });
});
