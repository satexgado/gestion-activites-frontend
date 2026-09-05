import { Component, HostListener, effect, input, output } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

/**
 * Generic slide-over panel — backdrop + panel sliding in from the right,
 * closable via the × button, a backdrop click, or Escape. The caller
 * supplies the body via <ng-content>; this shell only owns the title,
 * close affordance, and open/close mechanics, so it's reusable for any
 * "quick preview without navigating away" need, not just dossier
 * assignments.
 */
@Component({
  selector: 'app-preview-drawer',
  standalone: true,
  imports: [CdkTrapFocus],
  templateUrl: './preview-drawer.component.html',
  styleUrl: './preview-drawer.component.scss',
})
export class PreviewDrawerComponent {
  readonly open = input(false);
  readonly title = input('');

  readonly closed = output<void>();

  private lastFocusedElement: HTMLElement | null = null;

  constructor() {
    // Same focus-restore rationale as ModalShellComponent — cdkTrapFocus only handles the open
    // side, nothing puts focus back on the trigger once the drawer closes.
    effect(() => {
      if (this.open()) {
        this.lastFocusedElement = document.activeElement as HTMLElement;
      } else {
        this.lastFocusedElement?.focus();
        this.lastFocusedElement = null;
      }
    });
  }

  protected close(): void {
    this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    if (this.open()) {
      this.close();
    }
  }
}
