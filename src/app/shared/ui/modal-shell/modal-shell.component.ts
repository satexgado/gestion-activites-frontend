import { Component, HostListener, effect, input, output } from '@angular/core';
import { CdkTrapFocus } from '@angular/cdk/a11y';

/** Generic large centered modal — same backdrop/panel/CdkTrapFocus/Escape pattern already used by
 * PreviewDrawerComponent (side drawer) and ConfirmDialogComponent (small centered dialog), sized
 * for content that needs real width (e.g. a multi-step wizard), owned by whichever screen opens
 * it (no global service). */
@Component({
  selector: 'app-modal-shell',
  standalone: true,
  imports: [CdkTrapFocus],
  templateUrl: './modal-shell.component.html',
  styleUrl: './modal-shell.component.scss',
})
export class ModalShellComponent {
  readonly open = input(false);
  readonly title = input('');
  /** 'small' fits its width/height to content (capped) — for a quick action with ≤3 fields and no
   * supplementary info (e.g. assign, change-étape). 'sheet' is the large frame on wide screens and a
   * full-width bottom sheet on phones. Defaults to the original fixed large frame. */
  readonly size = input<'small' | 'large' | 'sheet'>('large');

  readonly closed = output<void>();

  private lastFocusedElement: HTMLElement | null = null;

  constructor() {
    // Restores focus to whatever triggered the modal once it closes — cdkTrapFocus only handles
    // the open side (trapping focus inside while shown), leaving a keyboard user dropped back to
    // <body> otherwise. Fires on any open() transition, regardless of who changed it (this
    // component's own close(), or the parent setting the input directly).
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
    if (this.open()) this.close();
  }
}
