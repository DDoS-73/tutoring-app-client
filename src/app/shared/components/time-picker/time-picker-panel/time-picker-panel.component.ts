import { CdkTrapFocus } from '@angular/cdk/a11y';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, output } from '@angular/core';
import { TimeOfDay } from '../../../models/time-of-day.model';
import { WheelColumnComponent } from '../wheel-column/wheel-column.component';

@Component({
  selector: 'app-time-picker-panel',
  templateUrl: './time-picker-panel.component.html',
  styleUrl: './time-picker-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [WheelColumnComponent],
  hostDirectives: [{ directive: CdkTrapFocus, inputs: ['cdkTrapFocusAutoCapture'] }],
  host: {
    role: 'dialog',
    'aria-modal': 'true',
    '[attr.aria-label]': 'label()',
  },
})
export class TimePickerPanelComponent {
  public readonly label = input.required<string>();
  public readonly time = input.required<TimeOfDay>();
  public readonly min = input.required<TimeOfDay>();
  public readonly max = input.required<TimeOfDay>();
  public readonly confirmed = output<TimeOfDay>();
  public readonly cancelled = output<void>();

  protected readonly hours = linkedSignal(() => this.time().hours);
  protected readonly minutes = linkedSignal(() => this.time().minutes);

  protected readonly hourValues = computed(() =>
    Array.from({ length: this.max().hours - this.min().hours + 1 }, (_, i) => this.min().hours + i)
  );
  protected readonly minuteValues = Array.from({ length: 60 }, (_, i) => i);
  protected readonly maxMinute = computed(() => (this.hours() === this.max().hours ? this.max().minutes : 59));

  protected confirm(): void {
    this.confirmed.emit(new TimeOfDay(this.hours(), this.minutes()).clamp(this.min(), this.max()));
  }
}
