import { computed, inject, Injectable, linkedSignal } from '@angular/core';
import { ParticipantService } from '../../../core/services/participant.service';
import { ParticipantRow } from '../../../shared/models/participant-row.model';
import { DateService } from './date.service';

interface PopupSource {
  week: Date[];
  rows: ParticipantRow[];
}

interface OpenBirthdayPopup {
  date: Date;
  pinned: boolean;
  byMouse: boolean;
}

@Injectable()
export class BirthdayPopupService {
  private static readonly CLOSE_DELAY_MS = 180;

  private readonly dateService = inject(DateService);
  private readonly participantService = inject(ParticipantService);
  // Changing the week closes the popup, and so does a refetch that removes its last student.
  private readonly state = linkedSignal<PopupSource, OpenBirthdayPopup | null>({
    source: () => ({ week: this.dateService.currentWeekDays(), rows: this.participantService.allRows() }),
    computation: ({ week, rows }, previous) => {
      const open = previous?.value;
      if (!open || previous.source.week !== week) return null;
      return ParticipantRow.withBirthdayOn(rows, open.date).length ? open : null;
    },
  });
  private closeTimer?: ReturnType<typeof setTimeout>;

  public readonly openDate = computed(() => this.state()?.date ?? null);
  public readonly isPinned = computed(() => this.state()?.pinned ?? false);
  public readonly openedByMouse = computed(() => this.state()?.byMouse ?? false);

  public hover(date: Date): void {
    if (this.isPinned()) return;
    this.keep();
    this.state.set({ date, pinned: false, byMouse: true });
  }

  public toggle(date: Date, byMouse: boolean): void {
    this.keep();
    const closes = this.openDate() === date && this.isPinned();
    this.state.set(closes ? null : { date, pinned: true, byMouse });
  }

  public keep(): void {
    clearTimeout(this.closeTimer);
  }

  public leave(): void {
    if (!this.state() || this.isPinned()) return;
    this.keep();
    this.closeTimer = setTimeout(() => this.close(), BirthdayPopupService.CLOSE_DELAY_MS);
  }

  public close(): void {
    this.keep();
    this.state.set(null);
  }
}
