import { Signal, computed, effect, signal, untracked } from '@angular/core';

export const WINDOW_STEP = 30;

/**
 * Progressive rendering of a long, already complete list ("infinite scroll" on the display side): only the first
 * `step` rows are rendered, `showMore()` (called by an infinite-scroll sentinel) reveals `step` more, and a new
 * source — a search, a filter — starts over from the top. Search and counts keep working on the whole list.
 * Must be created in an injection context (it registers an effect).
 */
export function createWindowedList<T>(source: Signal<T[]>, step = WINDOW_STEP) {
  const count = signal(step);
  effect(() => {
    source();
    untracked(() => count.set(step));
  });
  return {
    visible: computed(() => source().slice(0, count())),
    hasMore: computed(() => count() < source().length),
    showMore: () => count.update((n) => n + step),
  };
}
