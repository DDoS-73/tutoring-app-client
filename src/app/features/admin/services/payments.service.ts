import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable, Signal } from '@angular/core';
import { injectMutation, injectQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { lastValueFrom, map } from 'rxjs';
import { ApiUrl } from '../../../core/api/api-url';
import { ApiEndpoints } from '../../../core/api/endpoints';
import { QueryKeys } from '../../../core/api/query-keys';
import { QueryOptions } from '../../../core/api/query-options';
import { CalendarEvent, CalendarEventData } from '../../calendar/models/calendar-event.model';
import { MonthRange } from '../models/month-range.model';

export interface PaymentStatusUpdate {
  studentId: string | number;
  eventId: string | number;
  date: string;
  isPaid: boolean;
}

@Injectable({ providedIn: 'root' })
export class PaymentsService {
  private readonly http = inject(HttpClient);
  private readonly queryClient = inject(QueryClient);

  public createEventsQuery(range: Signal<MonthRange>) {
    return injectQuery(() => {
      const { from, to } = range();
      return {
        queryKey: QueryKeys.events.month(from, to),
        queryFn: () => this.getEventsForRange(from, to),
        ...QueryOptions.cachedForeverRefetchOnMount(),
      };
    });
  }

  public readonly updateStatusMutation = injectMutation(() => ({
    mutationFn: (body: PaymentStatusUpdate) => {
      const url = ApiUrl.of(ApiEndpoints.Events.payments(body.eventId));

      if (body.isPaid) {
        return lastValueFrom(this.http.post<void>(url, { occurrenceDate: body.date }));
      } else {
        const params = new HttpParams().set('occurrenceDate', body.date);
        return lastValueFrom(this.http.delete<void>(url, { params }));
      }
    },
    onSuccess: () => {
      this.queryClient.invalidateQueries({
        queryKey: QueryKeys.events.all(),
      });
    },
  }));

  private getEventsForRange(from: string, to: string): Promise<CalendarEvent[]> {
    const params = new HttpParams().set('from', from).set('to', to);
    return lastValueFrom(
      this.http
        .get<CalendarEventData[]>(ApiUrl.of(ApiEndpoints.Events.getAll), { params })
        .pipe(map((events) => events.map((event) => new CalendarEvent(event))))
    );
  }
}
