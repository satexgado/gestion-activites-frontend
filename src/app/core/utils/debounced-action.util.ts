import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';

/**
 * Collapses a burst of triggers into one call, `delayMs` after the last one — typing in a search box
 * should fire one request when the user pauses, not one per keystroke. Must be created in an injection
 * context (a field initializer); the pending call is dropped when the component is destroyed.
 *
 *     private readonly runSearch = debouncedAction(() => this.load());
 */
export function debouncedAction(action: () => void, delayMs = 250): () => void {
  const triggers = new Subject<void>();
  triggers.pipe(debounceTime(delayMs), takeUntilDestroyed(inject(DestroyRef))).subscribe(action);
  return () => triggers.next();
}
