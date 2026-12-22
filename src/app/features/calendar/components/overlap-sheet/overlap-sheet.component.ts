import { DatePipe, formatDate, I18nPluralPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, LOCALE_ID } from '@angular/core';
import { NZ_DRAWER_DATA, NzDrawerRef } from 'ng-zorro-antd/drawer';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { StringUtils } from '../../../../shared/utils/string.utils';
import { CalendarEvent } from '../../models/calendar-event.model';

@Component({
  selector: 'app-overlap-sheet',
  templateUrl: './overlap-sheet.component.html',
  styleUrl: './overlap-sheet.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, I18nPluralPipe, NzIconModule],
})
export class OverlapSheetComponent {
  // ng-zorro copies nzData onto the instance, so a member called `events` would be overwritten.
  protected readonly data = inject<{ events: CalendarEvent[] }>(NZ_DRAWER_DATA);
  protected readonly drawerRef = inject<NzDrawerRef<OverlapSheetComponent, CalendarEvent>>(NzDrawerRef);
  private readonly locale = inject(LOCALE_ID);

  protected readonly title = StringUtils.capitalizeFirst(
    formatDate(this.data.events[0].startTime, 'EEEE, d MMMM', this.locale)
  );
  protected readonly countLabels = {
    one: '# заняття',
    few: '# заняття',
    many: '# занять',
    other: '# заняття',
  };
}
