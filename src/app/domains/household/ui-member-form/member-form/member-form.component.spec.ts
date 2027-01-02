import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createMember } from '@finances-app/shared/data/household-test-factories/household-test-factories';
import {
    Member,
    MEMBER_COLOR_PALETTE,
    UpdateMemberInput,
} from '@finances-app/shared/data/member.model';
import {
    queryRequired,
    setInputValue,
} from '@finances-app/shared/util-testing/dom-test-helpers/dom-test-helpers';
import { Nullable } from '@finances-app/shared/util-types/nullability.types';
import { describe, expect, it } from 'vitest';
import { MemberFormComponent } from './member-form.component';

const MEMBERS_FIXTURE: readonly Member[] = [
    createMember({
        id: 'm1',
        name: 'Jan',
        colorHex: MEMBER_COLOR_PALETTE[0].hex,
        roleOrder: 1,
        defaultPersonalAccountId: 'a1',
    }),
    createMember({
        id: 'm2',
        createdAt: 2_000,
        updatedAt: 2_000,
        name: 'Ania',
        colorHex: MEMBER_COLOR_PALETTE[1].hex,
        roleOrder: 2,
        defaultPersonalAccountId: 'a2',
    }),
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
        const name1 = queryRequired<HTMLInputElement>(el, 'input[data-testid="edit-member1-name"]');
        const saveBtn = queryRequired<HTMLButtonElement>(el, 'button[data-testid="save-members"]');

        expect(name1.value).toBe('Jan');
        expect(saveBtn.disabled).toBe(true);

        setInputValue(name1, '   ');
        fixture.detectChanges();
        await fixture.whenStable();

        expect(saveBtn.disabled).toBe(true);
    });

    it('emits updated members when name and color swatch are changed', async () => {
        const fixture = await setup();
        const el = fixture.nativeElement as HTMLElement;
        let emitted: Nullable<readonly UpdateMemberInput[]> = null;

        fixture.componentInstance.saveMembers.subscribe((value) => {
            emitted = value;
        });

        const name1 = queryRequired<HTMLInputElement>(el, 'input[data-testid="edit-member1-name"]');
        const color2Buttons = Array.from(
            el.querySelectorAll<HTMLButtonElement>('[data-testid="edit-member2-colors"] button'),
        );

        setInputValue(name1, 'Jan K.');
        color2Buttons[3]?.click();
        fixture.detectChanges();
        await fixture.whenStable();

        const saveBtn = queryRequired<HTMLButtonElement>(el, 'button[data-testid="save-members"]');

        expect(saveBtn.disabled).toBe(false);
        saveBtn.click();

        expect(emitted).toEqual([
            { id: 'm1', name: 'Jan K.', colorHex: MEMBER_COLOR_PALETTE[0].hex },
            { id: 'm2', name: 'Ania', colorHex: MEMBER_COLOR_PALETTE[3].hex },
        ]);
    });

    it('renders and emits updates for 3 members dynamically', async () => {
        const threeMembers: readonly Member[] = [
            ...MEMBERS_FIXTURE,
            createMember({
                id: 'm3',
                createdAt: 3_000,
                updatedAt: 3_000,
                name: 'Marek',
                colorHex: MEMBER_COLOR_PALETTE[2].hex,
                roleOrder: 3,
                defaultPersonalAccountId: 'a3',
            }),
        ];
        const fixture = await setup(threeMembers);
        const el = fixture.nativeElement as HTMLElement;
        let emitted: Nullable<readonly UpdateMemberInput[]> = null;

        fixture.componentInstance.saveMembers.subscribe((value) => {
            emitted = value;
        });

        const name3 = queryRequired<HTMLInputElement>(el, 'input[data-testid="edit-member3-name"]');

        expect(name3.value).toBe('Marek');
        setInputValue(name3, 'Marek K.');
        fixture.detectChanges();
        await fixture.whenStable();

        queryRequired<HTMLButtonElement>(el, 'button[data-testid="save-members"]').click();

        expect(emitted).toEqual([
            { id: 'm1', name: 'Jan', colorHex: MEMBER_COLOR_PALETTE[0].hex },
            { id: 'm2', name: 'Ania', colorHex: MEMBER_COLOR_PALETTE[1].hex },
            { id: 'm3', name: 'Marek K.', colorHex: MEMBER_COLOR_PALETTE[2].hex },
        ]);
    });
});
