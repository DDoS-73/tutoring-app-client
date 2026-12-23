import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CalendarConfig } from '../../../features/calendar/models/calendar.config';
import { TimeOfDay } from '../../models/time-of-day.model';
import { TimePickerPanelComponent } from './time-picker-panel/time-picker-panel.component';

@Component({
  selector: 'app-time-picker',
  templateUrl: './time-picker.component.html',
  styleUrl: './time-picker.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayModule, TimePickerPanelComponent],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePickerComponent),
      multi: true,
    },
  ],
})
export class TimePickerComponent implements ControlValueAccessor {
  public readonly label = input.required<string>();

  protected readonly min = new TimeOfDay(CalendarConfig.startHour, 0);
  protected readonly max = new TimeOfDay(CalendarConfig.endHour, 0);
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 8 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -8 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -8 },
  ];

  private readonly value = signal<Date | null>(null);
  protected readonly disabled = signal(false);
  protected readonly isOpen = signal(false);

  private readonly time = computed(() => {
    const value = this.value();
    return value && TimeOfDay.fromDate(value);
  });
  protected readonly displayTime = computed(() => this.time()?.toString() ?? '');
  protected readonly initialTime = computed(() => (this.time() ?? this.min).clamp(this.min, this.max));

  private onChange: (value: Date) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  public writeValue(value: Date | null): void {
    this.value.set(value);
  }

  public registerOnChange(fn: (value: Date) => void): void {
    this.onChange = fn;
  }

  public registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  public setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected select(time: TimeOfDay): void {
    const value = time.applyTo(this.value() ?? new Date());
    this.value.set(value);
    this.onChange(value);
    this.close();
  }

  protected close(): void {
    this.isOpen.set(false);
    this.onTouched();
  }
}
