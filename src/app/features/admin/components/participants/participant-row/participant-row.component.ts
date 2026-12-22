import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ParticipantRow } from '../../../../../shared/models/participant-row.model';
import { SelectableRowDirective } from '../../../directives/selectable-row.directive';

@Component({
  selector: 'li[app-participant-row]',
  templateUrl: './participant-row.component.html',
  styleUrl: './participant-row.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzIconModule, RouterLink],
  host: {
    '[class.row-item--archived]': 'archived()',
  },
  hostDirectives: [{ directive: SelectableRowDirective, inputs: ['rowId', 'basePath'] }],
})
export class ParticipantRowComponent {
  protected readonly row = inject(SelectableRowDirective);

  public readonly participant = input.required<ParticipantRow>();
  public readonly archived = input(false);
  public readonly archivePending = input(false);
  public readonly unarchivePending = input(false);
  public readonly deletePending = input(false);

  public readonly archive = output<void>();
  public readonly unarchive = output<void>();
  public readonly delete = output<void>();

  protected onArchiveClick(event: MouseEvent): void {
    event.stopPropagation();
    this.archive.emit();
  }

  protected onUnarchiveClick(event: MouseEvent): void {
    event.stopPropagation();
    this.unarchive.emit();
  }

  protected onDeleteClick(event: MouseEvent): void {
    event.stopPropagation();
    this.delete.emit();
  }
}
