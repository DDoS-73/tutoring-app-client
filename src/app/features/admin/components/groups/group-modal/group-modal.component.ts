import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { GroupService } from '../../../../../core/services/group.service';
import { Group } from '../../../../../shared/models/group.model';
import { FormUtils, ModalUtils } from '../../../../../shared/utils';
import { GroupForm } from '../../../forms/group.form';

@Component({
  selector: 'app-group-modal',
  templateUrl: './group-modal.component.html',
  styleUrl: './group-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, NzIconModule],
})
export class GroupModalComponent {
  private readonly modalRef = inject(NzModalRef);
  private readonly groupService = inject(GroupService);
  private readonly notification = inject(NzNotificationService);

  protected readonly editData = inject<Group | null>(NZ_MODAL_DATA, { optional: true });
  protected readonly isEdit = !!this.editData;
  protected readonly form = new GroupForm(this.editData);
  private readonly formChanges = FormUtils.events(this.form);

  protected readonly isPending = computed(() =>
    this.isEdit ? this.groupService.updateMutation.isPending() : this.groupService.createMutation.isPending()
  );

  protected readonly isInvalid = computed(() => {
    this.formChanges();
    return this.form.invalid;
  });

  protected readonly nameError = computed(() => {
    this.formChanges();
    const control = this.form.controls.name;
    if (!FormUtils.isErrorVisible(control)) return null;
    return FormUtils.firstErrorMessage(control.errors, {
      required: 'Name is required.',
      length: `Name must be between ${GroupForm.NAME_MIN_LENGTH} and ${GroupForm.NAME_MAX_LENGTH} characters.`,
    });
  });

  constructor() {
    ModalUtils.blockCloseWhile(this.modalRef, this.isPending);
  }

  protected onClose(): void {
    if (this.isPending()) return;
    this.modalRef.close();
  }

  protected onSave(): void {
    if (this.isPending()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const dto = this.form.toDto();
    if (this.editData) {
      this.groupService.updateMutation.mutate(
        { id: this.editData.id, dto },
        this.callbacks('Changes saved successfully.')
      );
    } else {
      this.groupService.createMutation.mutate(dto, this.callbacks('Group created successfully.'));
    }
  }

  private callbacks(successMessage: string) {
    return {
      onSuccess: () => {
        this.notification.success('Success', successMessage);
        this.modalRef.close(true);
      },
      onError: (error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound) {
          this.modalRef.close();
          return;
        }
        this.form.applyServerErrors(error);
      },
    };
  }
}
