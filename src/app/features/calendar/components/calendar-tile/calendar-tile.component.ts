import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { EventCard } from '../../models/event-card.model';
import { Tile } from '../../models/tile.model';

@Component({
  selector: 'app-calendar-tile',
  templateUrl: './calendar-tile.component.html',
  styleUrl: './calendar-tile.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
})
export class CalendarTileComponent {
  public tile = input.required<Tile>();
  public cardSelected = output<EventCard>();
}
