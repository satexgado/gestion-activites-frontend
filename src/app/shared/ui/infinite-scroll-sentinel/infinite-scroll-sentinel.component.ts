import { Component, DestroyRef, ElementRef, effect, inject, input, output } from '@angular/core';

/**
 * Invisible marker placed after the last row of a list: emits `reached` when it comes within ~300 px of the
 * viewport (or of the scrolling container it sits in), i.e. when the next batch of rows should be loaded or
 * shown. While `disabled` (everything loaded, a request in flight, an error to retry) it stays silent; as soon as
 * it is enabled again while still in view — the new rows did not push it out of sight — it fires once more.
 */
@Component({
  selector: 'app-infinite-scroll-sentinel',
  template: '<div class="sentinel" aria-hidden="true"></div>',
  styles: ':host { display: block; height: 1px; }',
})
export class InfiniteScrollSentinelComponent {
  readonly disabled = input(false);
  readonly reached = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private visible = false;
  private observer: IntersectionObserver | null = null;

  constructor() {
    if (typeof IntersectionObserver !== 'undefined') {
      this.observer = new IntersectionObserver(
        (entries) => {
          this.visible = entries.some((e) => e.isIntersecting);
          if (this.visible && !this.disabled()) {
            this.reached.emit();
          }
        },
        { rootMargin: '300px 0px' }
      );
      this.observer.observe(this.host.nativeElement);
    }

    // Re-enabled while the marker is still in view: no new intersection event will come, so fire from here.
    effect(() => {
      if (!this.disabled() && this.visible) {
        queueMicrotask(() => {
          if (this.visible && !this.disabled()) {
            this.reached.emit();
          }
        });
      }
    });

    inject(DestroyRef).onDestroy(() => this.observer?.disconnect());
  }
}
