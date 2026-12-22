import { HttpClient, HttpStatusCode } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { lastValueFrom, map } from 'rxjs';
import { Group } from '../../shared/models/group.model';
import { ApiUrl } from './api-url';
import { ApiEndpoints } from './endpoints';
import { ErrorContext } from './error-context';
import { BulkParticipantsDto } from './participant.api';

export interface GroupDto {
  name: string;
}

@Injectable({ providedIn: 'root' })
export class GroupApi {
  private readonly http = inject(HttpClient);

  public getAll(): Promise<Group[]> {
    return lastValueFrom(
      this.http.get<Group[]>(ApiUrl.of(ApiEndpoints.Groups.getAll)).pipe(map((gs) => gs.sort(GroupApi.byName)))
    );
  }

  public create(dto: GroupDto): Promise<Group> {
    return lastValueFrom(
      this.http.post<Group>(ApiUrl.of(ApiEndpoints.Groups.create), dto, {
        context: ErrorContext.silence(HttpStatusCode.BadRequest),
      })
    );
  }

  public update(id: string, dto: GroupDto): Promise<void> {
    return lastValueFrom(
      this.http.patch<void>(ApiUrl.of(ApiEndpoints.Groups.update(id)), dto, {
        context: ErrorContext.silence(HttpStatusCode.BadRequest),
      })
    );
  }

  public deleteMany(ids: string[]): Promise<void> {
    const dto: BulkParticipantsDto = { ids };
    return lastValueFrom(this.http.post<void>(ApiUrl.of(ApiEndpoints.Groups.bulkDelete), dto));
  }

  public addMembers(id: string, ids: (string | number)[]): Promise<void> {
    const dto: BulkParticipantsDto = { ids: ids.map(String) };
    return lastValueFrom(this.http.post<void>(ApiUrl.of(ApiEndpoints.Groups.members(id)), dto));
  }

  public removeMember(id: string, participantId: string | number): Promise<void> {
    return lastValueFrom(this.http.delete<void>(ApiUrl.of(ApiEndpoints.Groups.member(id, participantId))));
  }

  private static byName(a: Group, b: Group): number {
    return a.name.localeCompare(b.name);
  }
}
