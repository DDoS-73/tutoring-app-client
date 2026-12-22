import { computed, inject, Injectable, signal, TemplateRef } from '@angular/core';
import { Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { GroupService } from '../../../core/services/group.service';
import { Group } from '../../../shared/models/group.model';
import { ParticipantRow } from '../../../shared/models/participant-row.model';
import { AppModalService } from '../../../shared/services/app-modal.service';
import { AdminPaths } from '../admin.paths';

@Injectable()
export class GroupCommandsService {
  private readonly groupService = inject(GroupService);
  private readonly modal = inject(AppModalService);
  private readonly notification = inject(NzNotificationService);
  private readonly router = inject(Router);

  public readonly deletingName = signal('');
  public readonly bulkCount = signal(0);

  private readonly removing = signal(false);
  public readonly removePending = computed(() => this.removing() || this.groupService.removeMemberMutation.isPending());

  public delete(group: Group, content: TemplateRef<void>): void {
    this.deletingName.set(group.name);
    this.modal.confirmDanger({
      title: 'Delete Group?',
      content,
      okText: 'Delete',
      iconType: 'delete',
      onOk: () =>
        new Promise((resolve) => {
          this.groupService.deleteManyMutation.mutate([group.id], {
            onSuccess: () => {
              this.leave();
              this.notification.success('Success', 'Group deleted.');
              resolve(true);
            },
            onError: () => resolve(true),
          });
        }),
    });
  }

  public deleteMany(groups: Group[], content: TemplateRef<void>, onSuccess?: () => void): void {
    const ids = groups.map((g) => g.id);
    if (ids.length === 0) return;
    this.bulkCount.set(ids.length);
    this.modal.confirmDanger({
      title: 'Delete groups?',
      content,
      okText: 'Delete',
      iconType: 'delete',
      onOk: () =>
        new Promise((resolve) => {
          this.groupService.deleteManyMutation.mutate(ids, {
            onSuccess: () => {
              this.notification.success('Success', `Deleted ${ids.length} ${ids.length === 1 ? 'group' : 'groups'}.`);
              this.leaveIfAnyActive(ids);
              onSuccess?.();
              resolve(true);
            },
            onError: () => resolve(true),
          });
        }),
    });
  }

  public removeMember(group: Group, member: ParticipantRow, onSuccess?: () => void): void {
    if (member.id == null || this.removePending()) return;
    this.removing.set(true);
    this.groupService.removeMemberMutation.mutate(
      { id: group.id, participantId: member.id },
      { onSuccess, onSettled: () => this.removing.set(false) }
    );
  }

  private leaveIfAnyActive(ids: string[]): void {
    if (ids.some((id) => this.router.url.startsWith(AdminPaths.group(id)))) {
      this.leave();
    }
  }

  private leave(): void {
    this.router.navigateByUrl(AdminPaths.groups);
  }
}
