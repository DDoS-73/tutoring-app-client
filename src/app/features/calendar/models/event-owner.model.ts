import { Group } from '../../../shared/models/group.model';
import { Participant } from '../../../shared/models/participant.model';
import { CalendarEventData, EventParticipantRef } from './calendar-event.model';

export enum EventOwnerKind {
  Student = 'student',
  Group = 'group',
}

export interface EventOwnerPayload {
  participant: EventParticipantRef | null;
  group: Group | null;
}

export class EventOwnerOption {
  constructor(
    public readonly kind: EventOwnerKind,
    public readonly id: string,
    public readonly name: string
  ) {}

  public get key(): string {
    return `${this.kind}:${this.id}`;
  }

  public toString(): string {
    return this.name;
  }

  public static students(participants: Participant[]): EventOwnerOption[] {
    return participants
      .filter((p) => p.id != null)
      .map((p) => new EventOwnerOption(EventOwnerKind.Student, String(p.id), p.name));
  }

  public static groups(groups: Group[]): EventOwnerOption[] {
    return groups.map((g) => new EventOwnerOption(EventOwnerKind.Group, g.id, g.name));
  }

  public static ofEvent(event: Partial<CalendarEventData>): EventOwnerOption | null {
    if (event.participant?.id != null) {
      return new EventOwnerOption(EventOwnerKind.Student, String(event.participant.id), event.participant.name);
    }
    if (event.group) {
      return new EventOwnerOption(EventOwnerKind.Group, event.group.id, event.group.name);
    }
    return null;
  }

  public static same(a: unknown, b: unknown): boolean {
    if (a instanceof EventOwnerOption && b instanceof EventOwnerOption) return a.key === b.key;
    if (a instanceof EventOwnerOption && typeof b === 'string') return a.name === b;
    if (typeof a === 'string' && b instanceof EventOwnerOption) return b.name === a;
    return false;
  }

  public static toPayload(
    value: EventOwnerOption | string | null,
    options: EventOwnerOption[],
    lockedKind: EventOwnerKind | null
  ): EventOwnerPayload | null {
    if (value instanceof EventOwnerOption) {
      return lockedKind && value.kind !== lockedKind ? null : EventOwnerOption.payloadOf(value);
    }
    const name = (value ?? '').trim();
    if (!name) return null;
    const allowed = (kind: EventOwnerKind) => lockedKind === null || lockedKind === kind;
    const match = (kind: EventOwnerKind) =>
      allowed(kind) ? options.find((o) => o.kind === kind && o.name === name) : undefined;
    const found = match(EventOwnerKind.Student) ?? match(EventOwnerKind.Group);
    if (found) return EventOwnerOption.payloadOf(found);
    return allowed(EventOwnerKind.Student) ? { participant: { name }, group: null } : null;
  }

  private static payloadOf(option: EventOwnerOption): EventOwnerPayload {
    const ref = { id: option.id, name: option.name };
    return option.kind === EventOwnerKind.Student
      ? { participant: ref, group: null }
      : { participant: null, group: ref };
  }
}
