import { Group } from '../../../shared/models/group.model';
import { Participant } from '../../../shared/models/participant.model';

export type EventParticipantRef = Pick<Participant, 'id' | 'name'>;

export interface CalendarEventData {
  id?: string | number;
  participant?: EventParticipantRef | null;
  group?: Group | null;
  startTime: Date | string;
  endTime: Date | string;
  recurrence: Recurrence;
  color: string;
  note?: string;
  isPaid?: boolean;
  paidAmount?: number | null;
}

export class CalendarEvent implements CalendarEventData {
  id?: string | number;
  participant?: EventParticipantRef | null;
  group?: Group | null;
  startTime: Date;
  endTime: Date;
  recurrence: Recurrence;
  color: string;
  note?: string;
  isPaid?: boolean;
  paidAmount?: number | null;

  constructor(calendarEvent: CalendarEventData) {
    this.id = calendarEvent.id;
    this.participant = calendarEvent.participant;
    this.group = calendarEvent.group;
    this.startTime = new Date(calendarEvent.startTime);
    this.endTime = new Date(calendarEvent.endTime);
    this.recurrence = new Recurrence(calendarEvent.recurrence);
    this.color = calendarEvent.color;
    this.note = calendarEvent.note;
    this.isPaid = calendarEvent.isPaid;
    this.paidAmount = calendarEvent.paidAmount;
  }

  public get ownerName(): string {
    return this.participant?.name ?? this.group?.name ?? '';
  }
}

export enum RecurrenceFrequency {
  NONE = 'NONE',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

export class Recurrence {
  frequency: RecurrenceFrequency;
  interval: number;
  endDate?: string;

  constructor(recurrence: Recurrence) {
    this.frequency = recurrence.frequency;
    this.interval = recurrence.interval;
    this.endDate = recurrence.endDate;
  }
}
