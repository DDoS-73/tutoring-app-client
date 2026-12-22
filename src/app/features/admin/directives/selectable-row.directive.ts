import { computed, Directive, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';
import { ListSelectionService } from '../services/list-selection.service';

@Directive({
  selector: '[appSelectableRow]',
  host: {
    '[class.checked]': 'checked()',
    '[class.selected]': 'routeActive()',
    '[class.is-selecting]': 'selectMode()',
    '(click)': 'onRowClick()',
  },
})
export class SelectableRowDirective {
  private readonly selection = inject(ListSelectionService);
  private readonly router = inject(Router);

  public readonly rowId = input.required<string | number | undefined>();
  public readonly basePath = input.required<string>();

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map(() => this.router.url)
    ),
    { initialValue: this.router.url }
  );

  public readonly selectMode = this.selection.selectMode.asReadonly();
  public readonly checked = computed(() => this.selection.isSelected(this.rowId()));
  protected readonly routeActive = computed(() => {
    const id = this.rowId();
    return id != null && this.currentUrl().startsWith(`${this.basePath()}/${id}`);
  });

  public toggle(): void {
    this.selection.toggle(this.rowId());
  }

  protected onRowClick(): void {
    if (this.selectMode()) this.toggle();
  }
}
