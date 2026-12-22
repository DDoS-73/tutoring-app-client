import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { NzAutocompleteModule } from 'ng-zorro-antd/auto-complete';
import { NzDatePickerComponent } from 'ng-zorro-antd/date-picker';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { TimePickerComponent } from '../../../../shared/components/time-picker/time-picker.component';
import { Group } from '../../../../shared/models/group.model';
import { Participant } from '../../../../shared/models/participant.model';
import { RECURRENCE_OPTIONS } from '../../const/recurrence.options';
import { TILE_COLORS_OPTIONS } from '../../const/tile-colors.options';
import { CalendarEvent, RecurrenceFrequency } from '../../models/calendar-event.model';
import { EventOwnerKind, EventOwnerOption, EventOwnerPayload } from '../../models/event-owner.model';
import { CalendarConfig } from '../../models/calendar.config';
import { EventFormControls, RecurrenceControls } from '../../models/event-form.model';
import { EventFormValidators } from '../../validators/event-form.validators';

@Component({
  selector: 'app-event-form',
  templateUrl: './event-form.component.html',
  styleUrls: ['./event-form.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    NzDatePickerComponent,
    NzAutocompleteModule,
    ReactiveFormsModule,
    FormsModule,
    TimePickerComponent,
    NzRadioModule,
    NzSelectModule,
  ],
})
export class EventFormComponent implements OnInit {
  public event = input.required<Partial<CalendarEvent>>();
  public students = input.required<Participant[]>();
  public groups = input.required<Group[]>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly saveAttempted = signal(false);

  public eventForm: FormGroup<EventFormControls> = new FormGroup(
    {
      participant: new FormControl<EventOwnerOption | string | null>(null, [Validators.required]),
      startTime: new FormControl<Date | null>(null, [Validators.required]),
      endTime: new FormControl<Date | null>(null, [Validators.required]),
      recurrence: new FormGroup<RecurrenceControls>({
        frequency: new FormControl<RecurrenceFrequency>(RecurrenceFrequency.NONE, [Validators.required]),
        interval: new FormControl<number>(1, [Validators.required]),
        endDate: new FormControl<string | null>(null),
      }),
      color: new FormControl<string | null>(null, [Validators.required]),
      note: new FormControl<string | null>(null, [Validators.maxLength(64)]),
    },
    { validators: EventFormValidators.timeRange }
  );

  protected participantsInputValue = signal('');
  protected readonly compareOwners = EventOwnerOption.same;

  protected readonly lockedKind = computed(() =>
    this.event().id != null ? (EventOwnerOption.ofEvent(this.event())?.kind ?? null) : null
  );

  private readonly allowedStudents = computed(() =>
    this.lockedKind() === EventOwnerKind.Group ? [] : EventOwnerOption.students(this.students())
  );

  private readonly allowedGroups = computed(() =>
    this.lockedKind() === EventOwnerKind.Student ? [] : EventOwnerOption.groups(this.groups())
  );

  private readonly allOptions = computed(() => [...this.allowedStudents(), ...this.allowedGroups()]);

  protected readonly studentOptions = computed(() => this.filterByInput(this.allowedStudents()));
  protected readonly groupOptions = computed(() => this.filterByInput(this.allowedGroups()));

  constructor() {
    effect(() => {
      this.allOptions();
      this.participantControl.updateValueAndValidity({ emitEvent: false });
    });
  }

  public ownerPayload(): EventOwnerPayload | null {
    return EventOwnerOption.toPayload(this.participantControl.value, this.allOptions(), this.lockedKind());
  }

  public showErrors(): void {
    this.eventForm.markAllAsTouched();
    this.saveAttempted.set(true);
    afterNextRender(() => this.scrollToFirstError(), { injector: this.injector });
  }

  private scrollToFirstError(): void {
    this.host.nativeElement.querySelector('.error-msg')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  protected readonly CalendarConfig = CalendarConfig;
  protected readonly RECURRENCE_OPTIONS = RECURRENCE_OPTIONS;
  protected readonly TILE_COLORS_OPTIONS = TILE_COLORS_OPTIONS;

  get participantControl() {
    return this.eventForm.controls['participant'];
  }

  get startTimeControl() {
    return this.eventForm.controls['startTime'];
  }

  get endTimeControl() {
    return this.eventForm.controls['endTime'];
  }

  ngOnInit(): void {
    const event = this.event();

    const owner = EventOwnerOption.ofEvent(event);
    this.participantsInputValue.set(owner?.name ?? '');
    this.participantControl.addValidators(
      EventFormValidators.ownerResolvable(() => this.allOptions(), this.lockedKind())
    );

    this.eventForm.patchValue({
      participant: owner,
      startTime: event.startTime,
      endTime: event.endTime,
      recurrence: {
        frequency: event.recurrence?.frequency ?? RecurrenceFrequency.NONE,
      },
      color: event.color,
      note: event.note,
    });

    this.participantControl.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((value) => this.participantsInputValue.set(typeof value === 'string' ? value : (value?.name ?? '')));

    this.startTimeControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((startTime) => {
      if (!startTime) return;
      const endTime = new Date(startTime);
      endTime.setMinutes(endTime.getMinutes() + 50);
      this.endTimeControl.setValue(endTime);
    });
  }

  private filterByInput(options: EventOwnerOption[]): EventOwnerOption[] {
    const query = this.participantsInputValue().toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(query));
  }

  protected onDateChange(date: Date): void {
    if (!this.startTimeControl.value || !this.endTimeControl.value) return;
    const newStartTimeDate = new Date(this.startTimeControl.value);

    newStartTimeDate.setDate(date.getDate());
    newStartTimeDate.setMonth(date.getMonth());
    newStartTimeDate.setFullYear(date.getFullYear());

    this.startTimeControl.setValue(newStartTimeDate, { emitEvent: false });

    const newEndTimeDate = new Date(this.endTimeControl.value);
    newEndTimeDate.setDate(date.getDate());
    newEndTimeDate.setMonth(date.getMonth());
    newEndTimeDate.setFullYear(date.getFullYear());

    this.endTimeControl.setValue(newEndTimeDate);
  }
}
