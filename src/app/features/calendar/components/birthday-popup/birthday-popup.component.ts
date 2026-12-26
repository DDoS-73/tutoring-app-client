import { DOCUMENT, I18nPluralPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, fromEvent, Observable } from 'rxjs';
import { ParticipantRow } from '../../../../shared/models/participant-row.model';
import { BirthdayPopupService } from '../../services/birthday-popup.service';

@Component({
  selector: 'app-birthday-popup',
  templateUrl: './birthday-popup.component.html',
  styleUrl: './birthday-popup.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [I18nPluralPipe],
  host: {
    '[class.bridge]': '!popup.isPinned()',
    '(pointerenter)': 'onPointerEnter($event)',
    '(pointerleave)': 'onPointerLeave($event)',
    '(click)': 'onClick($event)',
  },
})
export class BirthdayPopupComponent {
  // Smaller moves can still end in a click, which has to find the popup open to be stopped.
  private static readonly DRAG_START_PX = 10;

  public readonly people = input.required<ParticipantRow[]>();

  protected readonly popup = inject(BirthdayPopupService);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly ageLabels = {
    one: '# рік',
    few: '# роки',
    many: '# років',
    other: '# років',
  };

  private dragStartX = 0;

  constructor() {
    this.outside('scroll').subscribe(() => this.popup.close());
    this.outside<TouchEvent>('touchstart').subscribe((event) => (this.dragStartX = event.touches[0].clientX));
    this.outside<TouchEvent>('touchmove').subscribe((event) => {
      const distance = Math.abs(event.touches[0].clientX - this.dragStartX);
      if (distance > BirthdayPopupComponent.DRAG_START_PX) this.popup.close();
    });
  }

  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.popup.keep();
  }

  // Every touch ends with a pointerleave, even while the finger scrolls the list.
  protected onPointerLeave(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.popup.leave();
  }

  protected onClick(event: MouseEvent): void {
    // Only a click on the bridge has the host itself as its target.
    if (event.target === this.host) this.popup.close();
  }

  private outside<T extends Event>(type: string): Observable<T> {
    return fromEvent<T>(this.document, type, { capture: true, passive: true }).pipe(
      filter((event) => !this.host.contains(event.target as Node)),
      takeUntilDestroyed()
    );
  }
}
