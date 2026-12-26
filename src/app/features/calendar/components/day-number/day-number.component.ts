import { ConnectedPosition, OverlayModule } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import { ParticipantService } from '../../../../core/services/participant.service';
import { PartyHatComponent } from '../../../../shared/components/party-hat/party-hat.component';
import { ParticipantRow } from '../../../../shared/models/participant-row.model';
import { BirthdayPopupService } from '../../services/birthday-popup.service';
import { BirthdayPopupComponent } from '../birthday-popup/birthday-popup.component';

@Component({
  selector: 'app-day-number',
  templateUrl: './day-number.component.html',
  styleUrl: './day-number.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [OverlayModule, PartyHatComponent, BirthdayPopupComponent],
  host: {
    '(pointerdown)': 'onPointerdown($event)',
  },
})
export class DayNumberComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly participantService = inject(ParticipantService);
  protected readonly popup = inject(BirthdayPopupService);

  public readonly date = input.required<Date>();

  protected readonly people = computed(() =>
    ParticipantRow.withBirthdayOn(this.participantService.allRows(), this.date())
  );
  protected readonly isOpen = computed(() => this.popup.openDate() === this.date());
  protected readonly hovered = signal(false);
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 2 },
  ];

  private byMouse = false;

  protected onPointerdown(event: PointerEvent): void {
    this.byMouse = event.pointerType === 'mouse';
  }

  protected onHatEnter(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    this.hovered.set(true);
    this.popup.hover(this.date());
  }

  protected onHatLeave(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    this.hovered.set(false);
    this.popup.leave();
  }

  protected onHatClick(): void {
    this.popup.toggle(this.date(), this.byMouse);
  }

  protected onCellClick(): void {
    if (this.byMouse) {
      this.popup.close();
    } else {
      this.popup.toggle(this.date(), false);
    }
  }

  protected onOutsideClick(event: MouseEvent): void {
    const target = event.target as Element;
    if (this.host.contains(target)) return;
    // Another date with a hat: its own handler switches the popup.
    if (event.type === 'click' && target.closest('.cell-zone, .hat-zone')) return;
    event.stopPropagation();
    this.popup.close();
  }
}
