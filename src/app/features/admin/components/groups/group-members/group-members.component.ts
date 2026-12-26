import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { PartyHatComponent } from '../../../../../shared/components/party-hat/party-hat.component';
import { ParticipantRow } from '../../../../../shared/models/participant-row.model';

@Component({
  selector: 'app-group-members',
  templateUrl: './group-members.component.html',
  styleUrl: './group-members.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NzIconModule, NzSpinModule, PartyHatComponent],
})
export class GroupMembersComponent {
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  public readonly members = input.required<ParticipantRow[]>();
  public readonly loading = input(false);
  public readonly removePending = input(false);

  public readonly add = output<void>();
  public readonly remove = output<ParticipantRow>();

  public focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
