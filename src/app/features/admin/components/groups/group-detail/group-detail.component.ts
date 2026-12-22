import { ChangeDetectionStrategy, Component, effect, inject, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { ParticipantRow } from '../../../../../shared/models/participant-row.model';
import { Group } from '../../../../../shared/models/group.model';
import { AppModalService } from '../../../../../shared/services/app-modal.service';
import { ConfirmBodyComponent } from '../../../../../shared/components/confirm-body/confirm-body.component';
import { AdminPaths } from '../../../admin.paths';
import { GroupCommandsService } from '../../../services/group-commands.service';
import { GroupDetailService } from '../../../services/group-detail.service';

import { AddMembersModalComponent } from '../add-members-modal/add-members-modal.component';
import { GroupMembersComponent } from '../group-members/group-members.component';
import { GroupModalComponent } from '../group-modal/group-modal.component';

@Component({
  selector: 'app-group-detail',
  templateUrl: './group-detail.component.html',
  styleUrl: './group-detail.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzIconModule, NzSpinModule, RouterLink, ConfirmBodyComponent, GroupMembersComponent],
  providers: [GroupDetailService],
})
export class GroupDetailComponent {
  private readonly router = inject(Router);
  private readonly modal = inject(AppModalService);
  private readonly membersCard = viewChild(GroupMembersComponent);
  private readonly groupDetail = inject(GroupDetailService);

  protected readonly commands = inject(GroupCommandsService);

  protected readonly groupsPath = AdminPaths.groups;

  protected readonly isResolving = this.groupDetail.isResolving;
  protected readonly loadFailed = this.groupDetail.loadFailed;
  protected readonly group = this.groupDetail.group;
  protected readonly members = this.groupDetail.members;
  protected readonly membersLoading = this.groupDetail.membersLoading;

  protected onRemove(group: Group, member: ParticipantRow): void {
    this.commands.removeMember(group, member, () => this.membersCard()?.focusTitle());
  }

  protected onAddMembers(group: Group): void {
    this.modal.openForm(AddMembersModalComponent, group, 'compact');
  }

  protected onEdit(group: Group): void {
    this.modal.openForm(GroupModalComponent, group, 'compact');
  }

  constructor() {
    effect(() => {
      if (this.groupDetail.isResolved() && this.group() === null) {
        this.router.navigateByUrl(AdminPaths.groups);
      }
    });
  }
}
