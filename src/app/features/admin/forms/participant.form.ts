import { AbstractControl, FormControl, FormGroup, Validators } from '@angular/forms';
import { ParticipantDto } from '../../../core/api/participant.api';
import { DEFAULT_PARTICIPANT_PRICE, Participant } from '../../../shared/models/participant.model';
import { FormUtils } from '../../../shared/utils';
import { AdditionalInfoForm } from './additional-info.form';
import { CustomFieldValuesForm } from './custom-field-values.form';

export class ParticipantForm extends FormGroup<{
  name: FormControl<string>;
  price: FormControl<number>;
  additionalInfo: AdditionalInfoForm;
  customValues: CustomFieldValuesForm;
}> {
  public static readonly NAME_MIN_LENGTH = 2;
  public static readonly NAME_MAX_LENGTH = 24;

  constructor(participant: Participant | null) {
    super({
      name: new FormControl(participant?.name || '', {
        nonNullable: true,
        validators: [
          Validators.required,
          Validators.minLength(ParticipantForm.NAME_MIN_LENGTH),
          Validators.maxLength(ParticipantForm.NAME_MAX_LENGTH),
        ],
      }),
      price: new FormControl(participant?.price ?? DEFAULT_PARTICIPANT_PRICE, {
        nonNullable: true,
        validators: [Validators.required, Validators.min(0)],
      }),
      additionalInfo: new AdditionalInfoForm(participant),
      customValues: new CustomFieldValuesForm({}),
    });
  }

  public toDto(locale: string): ParticipantDto {
    const { name, price } = this.getRawValue();
    return { name, price, ...this.controls.additionalInfo.toDto(locale) };
  }

  public applyServerErrors(error: unknown): void {
    FormUtils.applyServerErrors(error, this.serverErrorTargets());
  }

  private serverErrorTargets(): Record<string, AbstractControl> {
    const info = this.controls.additionalInfo.controls;
    return {
      DateOfBirth: info.dateOfBirth,
      Contact: info.contact,
      'ParentContact.Name': info.parentContact.controls.name,
      'ParentContact.Phone': info.parentContact.controls.phone,
    };
  }
}
