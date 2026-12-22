import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

import { EventOwnerKind, EventOwnerOption } from '../models/event-owner.model';

export class EventFormValidators {
  public static readonly timeRange: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const startTime = control.get('startTime')?.value;
    const endTime = control.get('endTime')?.value;

    if (!startTime || !endTime) {
      return null;
    }

    return new Date(startTime) >= new Date(endTime) ? { invalidTimeRange: true } : null;
  };

  public static ownerResolvable(optionsFn: () => EventOwnerOption[], lockedKind: EventOwnerKind | null): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value as EventOwnerOption | string | null;
      if (typeof value === 'string' && !value.trim()) return { required: true };
      return EventOwnerOption.toPayload(value, optionsFn(), lockedKind) ? null : { ownerNotFound: true };
    };
  }
}
