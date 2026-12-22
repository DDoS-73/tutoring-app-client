import { computed, inject, Injectable, Signal } from '@angular/core';
import { injectMutation, injectQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { Group } from '../../shared/models/group.model';
import { GroupApi, GroupDto } from '../api/group.api';
import { QueryKeys } from '../api/query-keys';
import { QueryOptions } from '../api/query-options';

@Injectable({ providedIn: 'root' })
export class GroupService {
  private readonly api = inject(GroupApi);
  private readonly queryClient = inject(QueryClient);

  public readonly groupsQuery = injectQuery(() => ({
    queryKey: QueryKeys.groups.all(),
    queryFn: () => this.api.getAll(),
    ...QueryOptions.cachedForever(),
  }));

  public groupById(id: Signal<string | null | undefined>): Signal<Group | null> {
    return computed(() => {
      const key = id();
      if (key == null) return null;
      return this.groupsQuery.data()?.find((g) => g.id === key) ?? null;
    });
  }

  public readonly createMutation = injectMutation(() => ({
    mutationFn: (dto: GroupDto) => this.api.create(dto),
    onSuccess: () => this.invalidate(QueryKeys.groups.all()),
  }));

  public readonly updateMutation = injectMutation(() => ({
    mutationFn: ({ id, dto }: { id: string; dto: GroupDto }) => this.api.update(id, dto),
    onSuccess: () => Promise.all([this.invalidate(QueryKeys.groups.all()), this.invalidate(QueryKeys.events.all())]),
    onError: () => this.invalidate(QueryKeys.groups.all()),
  }));

  public readonly deleteManyMutation = injectMutation(() => ({
    mutationFn: (ids: string[]) => this.api.deleteMany(ids),
    onSuccess: () =>
      Promise.all([
        this.invalidate(QueryKeys.groups.all()),
        this.invalidate(QueryKeys.participants.all()),
        this.invalidate(QueryKeys.events.all()),
      ]),
    onError: () => this.invalidate(QueryKeys.groups.all()),
  }));

  public readonly addMembersMutation = injectMutation(() => ({
    mutationFn: ({ id, ids }: { id: string; ids: (string | number)[] }) => this.api.addMembers(id, ids),
    onSuccess: () => this.invalidate(QueryKeys.participants.active()),
    onError: () =>
      Promise.all([this.invalidate(QueryKeys.groups.all()), this.invalidate(QueryKeys.participants.active())]),
  }));

  public readonly removeMemberMutation = injectMutation(() => ({
    mutationFn: ({ id, participantId }: { id: string; participantId: string | number }) =>
      this.api.removeMember(id, participantId),
    onSuccess: () => this.invalidate(QueryKeys.participants.active()),
    onError: () =>
      Promise.all([this.invalidate(QueryKeys.groups.all()), this.invalidate(QueryKeys.participants.active())]),
  }));

  private invalidate(queryKey: readonly string[]): Promise<void> {
    return this.queryClient.invalidateQueries({ queryKey });
  }
}
