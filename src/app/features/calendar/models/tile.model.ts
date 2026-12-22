import { EventCard } from './event-card.model';

export interface Tile {
  startTime: Date;
  endTime: Date;
  cards: EventCard[];
}
