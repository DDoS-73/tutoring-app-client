import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzDropdownModule } from 'ng-zorro-antd/dropdown';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { PartyHatComponent } from '../../../../../shared/components/party-hat/party-hat.component';
import { ParticipantRow } from '../../../../../shared/models/participant-row.model';
import { SelectableRowDirective } from '../../../directives/selectable-row.directive';

@Component({
  selector: 'li[app-participant-row]',
  templateUrl: './participant-row.component.html',
  styleUrl: './participant-row.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzDropdownModule, NzIconModule, NzMenuModule, RouterLink, PartyHatComponent],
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
    // Disabled menu items still fire (click).
    if (this.archivePending()) return;
    this.archive.emit();
  }

  protected onUnarchiveClick(event: MouseEvent): void {
    event.stopPropagation();
    if (this.unarchivePending()) return;
    this.unarchive.emit();
  }

  protected onDeleteClick(event: MouseEvent): void {
    event.stopPropagation();
    if (this.deletePending()) return;
    this.delete.emit();
  }
}
