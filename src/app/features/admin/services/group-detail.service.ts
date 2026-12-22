import { computed, inject, Injectable } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { GroupService } from '../../../core/services/group.service';
import { ParticipantService } from '../../../core/services/participant.service';

@Injectable()
export class GroupDetailService {
  private readonly route = inject(ActivatedRoute);
  private readonly groupService = inject(GroupService);
  private readonly participantService = inject(ParticipantService);

  private readonly id = toSignal(this.route.paramMap.pipe(map((p) => p.get('id'))));

  readonly group = this.groupService.groupById(this.id);

  readonly members = computed(() => this.participantService.activeRows().filter((r) => r.groupId === this.id()));

  readonly isResolving = computed(() => this.groupService.groupsQuery.isPending());

  readonly loadFailed = computed(() => this.groupService.groupsQuery.isError());

  readonly isResolved = computed(() => this.groupService.groupsQuery.isSuccess());

  readonly membersLoading = computed(() => this.participantService.participantsQuery.isFetching());
}
