import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterOutlet } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { GroupService } from '../../../../core/services/group.service';
import { GroupUtils } from '../../../../shared/models/group.model';
import { ConfirmBodyComponent } from '../../../../shared/components/confirm-body/confirm-body.component';
import { AdminPaths } from '../../admin.paths';
import { GroupCommandsService } from '../../services/group-commands.service';
import { ListSelectionService } from '../../services/list-selection.service';
import { BulkActionBarComponent } from '../bulk-action-bar/bulk-action-bar.component';
import { AppModalService } from '../../../../shared/services/app-modal.service';
import { GroupModalComponent } from './group-modal/group-modal.component';
import { GroupRowComponent } from './group-row/group-row.component';

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  styleUrl: './groups.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [ListSelectionService],
  imports: [
    NzIconModule,
    NzSpinModule,
    FormsModule,
    RouterOutlet,
    ConfirmBodyComponent,
    GroupRowComponent,
    BulkActionBarComponent,
  ],
})
export class GroupsComponent {
  private readonly groupService = inject(GroupService);
  private readonly modal = inject(AppModalService);
  private readonly bulkDeleteConfirmTpl = viewChild.required<TemplateRef<void>>('bulkDeleteConfirmTpl');

  protected readonly commands = inject(GroupCommandsService);
  protected readonly selection = inject(ListSelectionService);

  protected readonly groupsPath = AdminPaths.groups;
  protected readonly groupsQuery = this.groupService.groupsQuery;
  protected readonly createMutation = this.groupService.createMutation;

  protected readonly searchQuery = signal('');
  protected readonly hasSelection = signal(false);

  protected readonly visibleRows = computed(() =>
    GroupUtils.filterByName(this.groupsQuery.data() ?? [], this.searchQuery())
  );

  private readonly selectedRows = computed(() => {
    const ids = this.selection.selectedIds();
    return this.visibleRows().filter((g) => ids.has(g.id));
  });

  constructor() {
    effect(() => this.selection.setScope(this.visibleRows()));
  }

  protected onNewGroup(): void {
    this.modal.openForm(GroupModalComponent, undefined, 'compact');
  }

  protected onBulkDelete(): void {
    this.commands.deleteMany(this.selectedRows(), this.bulkDeleteConfirmTpl(), () => this.selection.exit());
  }
}
