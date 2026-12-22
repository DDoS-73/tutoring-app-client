import { BasicFieldKey, ParentContact } from './basic-field.model';

export const DEFAULT_PARTICIPANT_PRICE = 400;

export interface Participant {
  id?: string | number;
  name: string;
  price?: number;
  isArchived?: boolean;
  groupId?: string | null;
  dateOfBirth?: string | null;
  contact?: string | null;
  parentContact?: ParentContact | null;
  hiddenBasicFields?: BasicFieldKey[];
}
