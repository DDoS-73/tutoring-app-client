import { BreakpointObserver } from '@angular/cdk/layout';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  Signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NzDrawerModule, NzDrawerService } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzModalModule, NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { MODAL_CLASS } from '../../../../shared/models/modal.const';
import { CalendarEvent } from '../../models/calendar-event.model';
import { EventCard } from '../../models/event-card.model';
import { Tile } from '../../models/tile.model';
import { BirthdayPopupService } from '../../services/birthday-popup.service';
import { DateService } from '../../services/date.service';
import { EventService } from '../../services/event.service';
import { CalendarTileComponent } from '../calendar-tile/calendar-tile.component';
import { CreateEventModalComponent } from '../create-event-modal/create-event-modal.component';
import { DayNumberComponent } from '../day-number/day-number.component';
import { OverlapSheetComponent } from '../overlap-sheet/overlap-sheet.component';
import { UpdateEventModalComponent } from '../update-event-modal/update-event-modal.component';
import { HighlightTodayDirective } from './../../directives/highlight-today.directive';
import { CalendarConfig } from './../../models/calendar.config';
import { HourPipe } from './../../pipes/hour.pipe';

@Component({
  selector: 'app-calendar-body',
  templateUrl: './calendar-body.component.html',
  styleUrls: ['./calendar-body.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    HighlightTodayDirective,
    HourPipe,
    CreateEventModalComponent,
    NzModalModule,
    NzDrawerModule,
    UpdateEventModalComponent,
    CalendarTileComponent,
    DayNumberComponent,
    NzIconModule,
    NgTemplateOutlet,
  ],
  providers: [BirthdayPopupService],
})
export class CalendarBodyComponent {
  private static readonly SHEET_MEDIA_QUERIES = ['(pointer: coarse)', '(max-width: 767.98px)'];

  private createEventModal = viewChild.required<TemplateRef<never>>('createEventModal');
  protected createEventModalRef?: NzModalRef;

  private updateEventModal = viewChild.required<TemplateRef<never>>('updateEventModal');
  protected updateEventModalRef?: NzModalRef;

  public week = input.required<Date[]>();
  public events = input.required<CalendarEvent[]>();

  private readonly dialog = inject(NzModalService);
  private readonly drawer = inject(NzDrawerService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly eventService = inject(EventService);
  protected readonly dateService = inject(DateService);

  private readonly cards = computed(() => EventCard.fromEvents(this.events() ?? []));
  protected tiles: Signal<Tile[]> = this._getTiles();
  protected isDataLoading = this._getIsDataLoading();
  protected readonly CalendarConfig = CalendarConfig;

  public openCreateDialog(tile: Tile) {
    let startTime: Date = tile.startTime;
    let endTime: Date = new Date(startTime);
    endTime.setMinutes(startTime.getMinutes() + 50);

    const calendarEvent: Partial<CalendarEvent> = { startTime, endTime };
    this.createEventModalRef = this.dialog.create({
      nzTitle: undefined,
      nzClosable: false,
      nzContent: this.createEventModal(),
      nzFooter: null,
      nzData: { calendarEvent },
      nzCentered: true,
      nzAutofocus: null,
      nzClassName: MODAL_CLASS.form,
    });
  }

  protected openCard(card: EventCard) {
    if (card.isOverlapping && this.breakpointObserver.isMatched(CalendarBodyComponent.SHEET_MEDIA_QUERIES)) {
      this._openOverlapSheet(card.group);
    } else {
      this.openUpdateDialog(card.event);
    }
  }

  protected openUpdateDialog(calendarEvent: CalendarEvent) {
    this.updateEventModalRef = this.dialog.create({
      nzTitle: undefined,
      nzClosable: false,
      nzContent: this.updateEventModal(),
      nzFooter: null,
      nzData: {
        calendarEvent,
      },
      nzCentered: true,
      nzAutofocus: null,
      nzClassName: MODAL_CLASS.form,
    });
  }

  private _openOverlapSheet(events: CalendarEvent[]) {
    this.drawer
      .create<OverlapSheetComponent, { events: CalendarEvent[] }, CalendarEvent>({
        nzContent: OverlapSheetComponent,
        nzData: { events },
        nzPlacement: 'bottom',
        nzHeight: 'auto',
        nzClosable: false,
        nzWrapClassName: 'bottom-sheet',
      })
      .afterClose.subscribe((event) => {
        if (event) this.openUpdateDialog(event);
      });
  }

  private _getIsDataLoading(): Signal<boolean> {
    return computed(
      () =>
        this.eventService.eventsQuery.isFetching() ||
        this.eventService.participantsQuery.isFetching() ||
        this.eventService.groupsQuery.isFetching()
    );
  }

  private _getTiles(): Signal<Tile[]> {
    return computed(() => {
      const cards: EventCard[] = this.cards();

      const weekDays: Date[] = this.dateService.currentWeekDays();
      const totalTiles: number = weekDays.length * CalendarConfig.hoursAmount;

      return new Array(totalTiles).fill(null).map((_, i) => {
        const dayIndex: number = i % 7;
        const hourIndex: number = Math.floor(i / 7) + CalendarConfig.startHour;

        const dayDate: Date = weekDays[dayIndex];

        const startTime = new Date(dayDate);
        startTime.setHours(hourIndex, 0, 0, 0);

        const endTime = new Date(startTime);
        endTime.setHours(startTime.getHours() + 1, 0, 0, 0);

        const tileCards = cards.filter(({ event }) => event.startTime >= startTime && event.startTime < endTime);

        return {
          startTime,
          endTime,
          cards: tileCards,
        };
      });
    });
  }
}
