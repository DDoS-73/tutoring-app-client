import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ConfirmBodyAction = 'archive' | 'unarchive' | 'delete';
export type ConfirmEntity = 'participant' | 'group';

@Component({
  selector: 'app-confirm-body',
  templateUrl: './confirm-body.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmBodyComponent {
  public readonly name = input('');
  public readonly count = input<number>();
  public readonly action = input.required<ConfirmBodyAction>();
  public readonly entity = input<ConfirmEntity>('participant');

  protected readonly singleBody = computed(() => {
    const verb = this.action() === 'archive' ? 'will be moved to archive' : 'will be deleted forever';
    if (this.entity() === 'group') {
      return `${verb}. Past lessons will remain; future lessons with this group will be cancelled and its participants will be removed from the group.`;
    }
    return `${verb}. Past events will remain; future events with this participant will be cancelled.`;
  });

  protected readonly bulkBody = computed(() => {
    const n = this.count() ?? 0;
    if (this.entity() === 'group') {
      return n === 1
        ? '1 group will be deleted forever. Past lessons will remain; future lessons will be cancelled and its participants will be removed from the group.'
        : `${n} groups will be deleted forever. Past lessons will remain; future lessons will be cancelled and their participants will be removed from the groups.`;
    }
    const plural = n === 1 ? 'participant' : 'participants';
    switch (this.action()) {
      case 'archive':
        return `${n} ${plural} will be moved to Archived. You can restore ${n === 1 ? 'it' : 'them'} anytime.`;
      case 'unarchive':
        return `${n} ${plural} will be restored to Active.`;
      case 'delete':
        return `${n} ${plural} and ${n === 1 ? 'its' : 'their'} lesson history will be permanently deleted. This cannot be undone.`;
    }
  });
}
