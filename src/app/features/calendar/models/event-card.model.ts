import { DateUtils } from '../../../shared/utils/date.utils';
import type { CalendarEvent } from './calendar-event.model';
import { CalendarConfig } from './calendar.config';

export class EventCard {
  private static readonly MINUTE_MS = 60_000;
  private static readonly SHIFT_BY_LANE_COUNT = [0, 0, 23, 18.5];
  private static readonly MAX_TOTAL_SHIFT = 45;

  public readonly event: CalendarEvent;
  public readonly group: CalendarEvent[];
  public readonly lane: number;
  public readonly laneCount: number;

  private constructor(event: CalendarEvent, group: CalendarEvent[], lane: number, laneCount: number) {
    this.event = event;
    this.group = group;
    this.lane = lane;
    this.laneCount = laneCount;
  }

  public static fromEvents(events: CalendarEvent[]): EventCard[] {
    const sorted = events.filter(EventCard.isOnGrid).sort(EventCard.compare);
    return EventCard.toGroups(sorted).flatMap(EventCard.fromGroup);
  }

  private static isOnGrid(event: CalendarEvent): boolean {
    const hour = event.startTime.getHours();
    return hour >= CalendarConfig.startHour && hour <= CalendarConfig.endHour;
  }

  private static compare(a: CalendarEvent, b: CalendarEvent): number {
    return (
      a.startTime.getTime() - b.startTime.getTime() ||
      b.endTime.getTime() - a.endTime.getTime() ||
      a.ownerName.localeCompare(b.ownerName)
    );
  }

  private static toGroups(sorted: CalendarEvent[]): CalendarEvent[][] {
    const groups: CalendarEvent[][] = [];
    let groupEnd = 0;

    for (const event of sorted) {
      const group = groups[groups.length - 1];
      const joins =
        !!group && DateUtils.isSameDate(group[0].startTime, event.startTime) && event.startTime.getTime() < groupEnd;

      if (joins) {
        group.push(event);
        groupEnd = Math.max(groupEnd, event.endTime.getTime());
      } else {
        groups.push([event]);
        groupEnd = event.endTime.getTime();
      }
    }

    return groups;
  }

  private static fromGroup(group: CalendarEvent[]): EventCard[] {
    const laneEnds: number[] = [];
    const lanes = group.map((event) => {
      const freeLane = laneEnds.findIndex((end) => end <= event.startTime.getTime());
      const lane = freeLane === -1 ? laneEnds.length : freeLane;
      laneEnds[lane] = event.endTime.getTime();
      return lane;
    });

    return group.map((event, i) => new EventCard(event, group, lanes[i], laneEnds.length));
  }

  public get step(): number {
    return EventCard.SHIFT_BY_LANE_COUNT[this.laneCount] ?? EventCard.MAX_TOTAL_SHIFT / (this.laneCount - 1);
  }

  public get left(): number {
    return this.lane * this.step;
  }

  public get width(): number {
    return 100 - (this.laneCount - 1) * this.step;
  }

  public get top(): number {
    return (this.event.startTime.getMinutes() / 60) * 100;
  }

  public get height(): number {
    const minutes = (this.event.endTime.getTime() - this.event.startTime.getTime()) / EventCard.MINUTE_MS;
    return (minutes / 60) * 100;
  }

  public get isOverlapping(): boolean {
    return this.group.length > 1;
  }

  public get isShifted(): boolean {
    return this.lane > 0;
  }

  public get isBehind(): boolean {
    return this.lane < this.laneCount - 1;
  }

  public get zIndex(): number {
    return this.lane + 1;
  }
}
