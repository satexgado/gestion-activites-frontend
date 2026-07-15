import { Component, ElementRef, HostListener, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Single reusable "?" affordance for contextual help — same open/close-on-outside-click
 * shape as export-menu.component.ts / chart-renderer's chart-type-dropdown, so every
 * popover in the app behaves identically. Drop next to any label/section that could
 * confuse a first-time user; optionally deep-links to a Help Center chapter.
 */
@Component({
  selector: 'app-help-tooltip',
  imports: [RouterLink],
  templateUrl: './help-tooltip.component.html',
  styleUrl: './help-tooltip.component.scss',
})
export class HelpTooltipComponent {
  private static nextId = 0;

  private readonly elementRef = inject(ElementRef);

  /** Unique per instance so `aria-describedby` on the trigger can target this instance's panel, not just any one on the page. */
  protected readonly panelId = `help-tooltip-panel-${HelpTooltipComponent.nextId++}`;

  readonly text = input.required<string>();
  /** Help-center chapter id (see help-chapters.ts) for an optional "En savoir plus" link. */
  readonly chapterId = input<string>();
  readonly label = input('Aide');
  /** Help center route — backoffice screens use the default, portal screens pass '/portal/aide'. */
  readonly basePath = input('/aide');

  protected readonly open = signal(false);

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected close(): void {
    this.open.set(false);
  }

  @HostListener('document:click', ['$event.target'])
  protected onDocumentClick(target: EventTarget | null): void {
    if (this.open() && target instanceof Node && !this.elementRef.nativeElement.contains(target)) {
      this.close();
    }
  }

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.close();
  }
}
