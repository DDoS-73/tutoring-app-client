import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { Group } from '../../../../../shared/models/group.model';
import { SelectableRowDirective } from '../../../directives/selectable-row.directive';

@Component({
  selector: 'li[app-group-row]',
  templateUrl: './group-row.component.html',
  styleUrl: './group-row.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzIconModule, RouterLink],
  hostDirectives: [{ directive: SelectableRowDirective, inputs: ['rowId', 'basePath'] }],
})
export class GroupRowComponent {
  protected readonly row = inject(SelectableRowDirective);

  public readonly group = input.required<Group>();
}
