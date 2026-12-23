import { DecimalPipe } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnInit,
  signal,
} from '@angular/core';
import { WheelTrack } from '../../../models/wheel-track.model';

interface MouseDrag {
  startY: number;
  startScrollTop: number;
}

@Component({
  selector: 'app-wheel-column',
  templateUrl: './wheel-column.component.html',
  styleUrl: './wheel-column.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DecimalPipe],
  host: {
    role: 'spinbutton',
    tabindex: '0',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuemin]': 'track().min',
    '[attr.aria-valuemax]': 'track().lastAllowed',
    '[class.dragging]': 'isDragging()',
    '(scroll)': 'onScroll()',
    '(wheel)': 'onWheel($event)',
    '(click)': 'onClick($event)',
    '(keydown.arrowUp)': 'step(1, $event)',
    '(keydown.arrowDown)': 'step(-1, $event)',
    '(touchstart)': 'onTouchStart()',
    '(touchend)': 'onTouchEnd()',
    '(touchcancel)': 'onTouchEnd()',
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp()',
    '(pointercancel)': 'onPointerUp()',
  },
})
export class WheelColumnComponent implements OnInit {
  private static readonly ROW_HEIGHT = 40;
  private static readonly ROWS_ABOVE_CENTER = 2;
  private static readonly SETTLE_DELAY_MS = 120;
  private static readonly DRAG_THRESHOLD_PX = 4;

  public readonly label = input.required<string>();
  public readonly values = input.required<number[]>();
  public readonly max = input(Number.MAX_SAFE_INTEGER);
  public readonly loop = input(false, { transform: booleanAttribute });
  public readonly value = model.required<number>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scrollBehavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'instant'
    : 'smooth';

  protected readonly track = computed(() => new WheelTrack(this.values(), this.max(), this.loop()));
  protected readonly centerRow = signal(0);
  protected readonly isDragging = signal(false);

  // Set while an animated scroll runs, so the rows it passes don't overwrite the chosen value.
  private targetRow: number | null = null;
  private settleTimer?: ReturnType<typeof setTimeout>;
  private isTouching = false;
  private drag: MouseDrag | null = null;
  private ignoreNextClick = false;
  private wheelDelta = 0;

  constructor() {
    afterNextRender(() => this.jumpTo(this.centerRow()));
    effect(() => {
      this.track();
      this.scheduleSettle();
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.settleTimer));
  }

  public ngOnInit(): void {
    this.centerRow.set(this.track().homeRow(this.value()));
  }

  protected onScroll(): void {
    const row = Math.round(this.element.scrollTop / WheelColumnComponent.ROW_HEIGHT);
    this.centerRow.set(this.track().clampRow(row));
    if (this.targetRow === null) this.value.set(this.track().valueAt(this.centerRow()));
    this.scheduleSettle();
  }

  protected onWheel(event: WheelEvent): void {
    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL ? 1 : WheelColumnComponent.ROW_HEIGHT;
    this.wheelDelta += event.deltaY * unit;
    if (Math.abs(this.wheelDelta) < WheelColumnComponent.ROW_HEIGHT) return;
    this.step(Math.sign(this.wheelDelta));
    this.wheelDelta = 0;
  }

  protected onClick(event: MouseEvent): void {
    if (this.ignoreNextClick) return;
    const clickedRow = Math.floor(
      (event.clientY - this.element.getBoundingClientRect().top) / WheelColumnComponent.ROW_HEIGHT
    );
    this.step(clickedRow - WheelColumnComponent.ROWS_ABOVE_CENTER);
  }

  protected step(delta: number, event?: Event): void {
    event?.preventDefault();
    const row = (this.targetRow ?? this.centerRow()) + delta;
    if (this.track().isAllowed(row)) this.scrollTo(row);
  }

  protected onTouchStart(): void {
    this.isTouching = true;
    this.targetRow = null;
  }

  protected onTouchEnd(): void {
    this.isTouching = false;
    this.scheduleSettle();
  }

  // Touch scrolls the column natively; a mouse can't, so dragging with it is done by hand.
  protected onPointerDown(event: PointerEvent): void {
    this.ignoreNextClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    this.drag = { startY: event.clientY, startScrollTop: this.element.scrollTop };
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.drag) return;
    if (event.buttons === 0) {
      this.onPointerUp();
      return;
    }
    const distance = event.clientY - this.drag.startY;
    if (!this.isDragging()) {
      if (Math.abs(distance) < WheelColumnComponent.DRAG_THRESHOLD_PX) return;
      this.element.setPointerCapture(event.pointerId);
      this.isDragging.set(true);
      this.targetRow = null;
    }
    this.element.scrollTop = this.drag.startScrollTop - distance;
  }

  protected onPointerUp(): void {
    if (this.drag && this.isDragging()) {
      this.ignoreNextClick = true;
      this.scrollTo(this.centerRow());
    }
    this.drag = null;
    this.scheduleSettle();
  }

  private scrollTo(row: number): void {
    this.targetRow = row;
    this.value.set(this.track().valueAt(row));
    this.element.scrollTo({ top: row * WheelColumnComponent.ROW_HEIGHT, behavior: this.scrollBehavior });
    this.scheduleSettle();
  }

  private jumpTo(row: number): void {
    this.element.scrollTo({ top: row * WheelColumnComponent.ROW_HEIGHT, behavior: 'instant' });
  }

  // `scrollend` is missing in older Safari versions, so a pause in scroll events marks the end instead.
  private scheduleSettle(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.settle(), WheelColumnComponent.SETTLE_DELAY_MS);
  }

  private settle(): void {
    if (this.isTouching || this.drag) return;
    const row = this.targetRow ?? this.centerRow();
    const allowedRow = this.track().nearestAllowedRow(row);
    const homeRow = this.track().homeRow(this.track().valueAt(row));
    this.targetRow = null;
    this.isDragging.set(false);

    if (allowedRow !== row) {
      this.scrollTo(allowedRow);
    } else if (this.centerRow() !== homeRow) {
      this.jumpTo(homeRow);
    }
  }
}
