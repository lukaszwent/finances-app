import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { applyEach, FieldTree, form, maxLength, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import {
    Member,
    MEMBER_COLOR_PALETTE,
    MemberColorOption,
    UpdateMemberInput,
} from '@finances-app/shared/data/member.model';
import { FormActionsComponent } from '@finances-app/shared/ui-form-fields/form-actions/form-actions.component';
import { notBlank } from '@finances-app/shared/util-forms/not-blank-validator/not-blank-validator';
import { MemberFieldsGroupComponent } from '../../ui-member-fields-group/member-fields-group/member-fields-group.component';
import { MemberFormDraft } from '../member-form.types';

const MAX_NAME_LENGTH = 40;

@Component({
    selector: 'app-member-form',
    imports: [FormActionsComponent, MatButton, MemberFieldsGroupComponent],
    templateUrl: './member-form.component.html',
    styleUrl: './member-form.component.scss',
})
export class MemberFormComponent {
    public readonly members = input.required<readonly Member[]>();
    public readonly colorPalette = input<readonly MemberColorOption[]>(MEMBER_COLOR_PALETTE);
    public readonly saving = input(false);

    public readonly saveMembers = output<readonly UpdateMemberInput[]>();

    protected readonly model = signal<MemberFormDraft[]>([]);
    protected readonly membersForm = this.createMembersForm();
    protected readonly isDirty = computed(() => this.hasUnsavedChanges());

    constructor() {
        effect(() => this.syncModelFromInput());
    }

    protected selectColor(memberField: FieldTree<MemberFormDraft>, hex: string): void {
        memberField.colorHex().value.set(hex);
    }

    protected onSubmit(): void {
        const current = this.model();

        if (
            current.length === 0 ||
            this.membersForm().invalid() ||
            !this.isDirty() ||
            this.saving()
        ) {
            return;
        }

        this.saveMembers.emit(
            current.map((member) => ({
                id: member.id,
                name: member.name.trim(),
                colorHex: member.colorHex,
            })),
        );
    }

    private createMembersForm() {
        return form(this.model, (membersPath) => {
            applyEach(membersPath, (memberPath) => {
                required(memberPath.name, { message: 'Imię domownika jest wymagane.' });
                validate(memberPath.name, notBlank('Imię domownika jest wymagane.'));
                maxLength(memberPath.name, MAX_NAME_LENGTH, { message: 'Maksymalnie 40 znaków.' });
            });
        });
    }

    private hasUnsavedChanges(): boolean {
        const source = this.members();
        const current = this.model();

        if (source.length === 0 || source.length !== current.length) {
            return false;
        }

        return current.some((draft, index) => {
            const original = source[index];

            return draft.name.trim() !== original.name || draft.colorHex !== original.colorHex;
        });
    }

    private syncModelFromInput(): void {
        const source = this.members();

        untracked(() => {
            const current = this.model();
            const sameMembers =
                current.length === source.length &&
                current.every((draft, index) => draft.id === source[index].id);

            if (!sameMembers) {
                this.model.set(
                    source.map((member) => ({
                        id: member.id,
                        name: member.name,
                        colorHex: member.colorHex,
                    })),
                );

                return;
            }

            source.forEach((member, index) => {
                const memberField = this.membersForm[index];

                if (!memberField) {
                    return;
                }

                if (memberField.name().value() !== member.name) {
                    memberField.name().value.set(member.name);
                }

                if (memberField.colorHex().value() !== member.colorHex) {
                    memberField.colorHex().value.set(member.colorHex);
                }
            });
        });
    }
}
