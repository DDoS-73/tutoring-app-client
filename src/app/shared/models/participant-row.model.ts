import { StringUtils } from '../utils/string.utils';
import { BasicFieldKey, ParentContact } from './basic-field.model';
import { Birthday } from './birthday.model';
import { DEFAULT_PARTICIPANT_PRICE, Participant } from './participant.model';

export class ParticipantRow implements Participant {
  id?: string | number;
  name: string;
  price?: number;
  isArchived: boolean;
  groupId: string | null;
  dateOfBirth?: string | null;
  contact?: string | null;
  parentContact?: ParentContact | null;
  hiddenBasicFields?: BasicFieldKey[];
  initials: string;
  avatarColor: string;
  private readonly birthday: Birthday | null;

  constructor(participant: Participant) {
    this.id = participant.id;
    this.name = participant.name;
    this.price = participant.price;
    this.isArchived = participant.isArchived ?? false;
    this.groupId = participant.groupId ?? null;
    this.dateOfBirth = participant.dateOfBirth;
    this.contact = participant.contact;
    this.parentContact = participant.parentContact;
    this.hiddenBasicFields = participant.hiddenBasicFields;
    this.initials = StringUtils.toInitials(participant.name);
    this.avatarColor = StringUtils.avatarColor(participant.name);
    this.birthday = participant.dateOfBirth ? new Birthday(participant.dateOfBirth) : null;
  }

  public get pricePerClass(): number {
    return this.price ?? DEFAULT_PARTICIPANT_PRICE;
  }

  public get hasBirthdayToday(): boolean {
    return this.birthday?.isOn(Birthday.today) ?? false;
  }

  public get age(): number | null {
    return this.birthday?.ageOn(Birthday.today) ?? null;
  }

  public static fromList(participants: Participant[]): ParticipantRow[] {
    return participants.map((participant) => new ParticipantRow(participant));
  }

  public static withBirthdayOn(rows: ParticipantRow[], date: Date): ParticipantRow[] {
    const celebrating = rows.filter((row) => row.birthday?.isOn(date));
    // While an archive or restore refetches, a student can be in both lists.
    const unique = new Map(celebrating.map((row) => [row.id, row]));
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name, 'uk'));
  }

  public static filterByName<T extends { name: string }>(rows: T[], rawQuery: string): T[] {
    const query = rawQuery.toLowerCase().trim();
    if (!query) return rows;
    return rows.filter((r) => r.name.toLowerCase().includes(query));
  }
}
