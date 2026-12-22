import { AbstractControl, FormControl, FormGroup, ValidationErrors, Validators } from '@angular/forms';
import { GroupDto } from '../../../core/api/group.api';
import { Group } from '../../../shared/models/group.model';
import { FormUtils } from '../../../shared/utils';

export class GroupForm extends FormGroup<{ name: FormControl<string> }> {
  public static readonly NAME_MIN_LENGTH = 2;
  public static readonly NAME_MAX_LENGTH = 24;

  constructor(group: Group | null) {
    super({
      name: new FormControl(group?.name ?? '', {
        nonNullable: true,
        validators: [Validators.required, GroupForm.trimmedLength],
      }),
    });
  }

  public static trimmedLength(control: AbstractControl<string>): ValidationErrors | null {
    const length = (control.value ?? '').trim().length;
    if (length === 0) return { required: true };
    const valid = length >= GroupForm.NAME_MIN_LENGTH && length <= GroupForm.NAME_MAX_LENGTH;
    return valid ? null : { length: true };
  }

  public toDto(): GroupDto {
    return { name: this.controls.name.value.trim() };
  }

  public applyServerErrors(error: unknown): void {
    FormUtils.applyServerErrors(error, { Name: this.controls.name });
  }
}
