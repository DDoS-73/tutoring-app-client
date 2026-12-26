import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { GroupService } from '../../../../../core/services/group.service';
import { ParticipantService } from '../../../../../core/services/participant.service';
import { PartyHatComponent } from '../../../../../shared/components/party-hat/party-hat.component';
import { Group } from '../../../../../shared/models/group.model';
import { ParticipantRow } from '../../../../../shared/models/participant-row.model';
import { ModalUtils } from '../../../../../shared/utils';
import { ListSelectionService } from '../../../services/list-selection.service';

@Component({
  selector: 'app-add-members-modal',
  templateUrl: './add-members-modal.component.html',
  styleUrl: './add-members-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, NzIconModule, NzSpinModule, PartyHatComponent],
  providers: [ListSelectionService],
})
export class AddMembersModalComponent {
  private readonly modalRef = inject(NzModalRef);
  private readonly groupService = inject(GroupService);
  private readonly participantService = inject(ParticipantService);
  private readonly notification = inject(NzNotificationService);

  protected readonly selection = inject(ListSelectionService);
  protected readonly group = inject<Group>(NZ_MODAL_DATA);
  protected readonly query = signal('');

  private readonly candidates = computed(() => this.participantService.activeRows().filter((r) => r.groupId == null));

  protected readonly loading = computed(() => this.participantService.participantsQuery.isPending());
  protected readonly hasCandidates = computed(() => this.candidates().length > 0);
  protected readonly visible = computed(() => ParticipantRow.filterByName(this.candidates(), this.query()));

  protected readonly isPending = this.groupService.addMembersMutation.isPending;

  constructor() {
    ModalUtils.blockCloseWhile(this.modalRef, this.isPending);
    effect(() => this.selection.setScope(this.candidates()));
  }

  protected onClose(): void {
    if (this.isPending()) return;
    this.modalRef.close();
  }

  protected onSave(): void {
    const ids = [...this.selection.selectedIds()];
    if (this.isPending() || ids.length === 0) return;
    this.groupService.addMembersMutation.mutate(
      { id: this.group.id, ids },
      {
        onSuccess: () => {
          this.notification.success('Success', 'Participants added to the group.');
          this.modalRef.close(true);
        },
        onError: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === HttpStatusCode.NotFound) {
            this.modalRef.close();
          }
        },
      }
    );
  }
}
