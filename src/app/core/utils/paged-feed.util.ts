import { computed, signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { PaginatedResponse } from '../models/common/pagination.model';

/**
 * A list fetched page by page from the server and appended as the user scrolls (infinite scroll backed by
 * server-side pagination — the complement of `createWindowedList`, which only slices a list already complete in
 * memory). `reset()` starts over from page 1 (a new period, a new filter) and drops any response still in flight
 * for the previous query, so a slow answer can never land in the new list.
 */
export function createPagedFeed<T, R extends PaginatedResponse<T> = PaginatedResponse<T>>(fetchPage: (page: number) => Observable<R>) {
  const items = signal<T[]>([]);
  /** The whole first response of the query — for what rides along with the rows (a total row, counters). */
  const first = signal<R | null>(null);
  const total = signal(0);
  const loading = signal(false);
  const failed = signal(false);
  const currentPage = signal(0);
  const lastPage = signal(1);
  let generation = 0;
  let inflight: Subscription | null = null;

  const hasMore = computed(() => currentPage() === 0 || currentPage() < lastPage());
  /** What an infinite-scroll sentinel should wait for: a request in flight, an error to retry, or nothing left. */
  const idle = computed(() => loading() || failed() || !hasMore());

  function loadMore(): void {
    if (loading() || failed() || !hasMore()) {
      return;
    }
    const mine = generation;
    loading.set(true);
    inflight = fetchPage(currentPage() + 1).subscribe({
      next: (response) => {
        if (mine !== generation) {
          return;
        }
        items.update((list) => [...list, ...response.data]);
        if (response.meta.current_page === 1) {
          first.set(response);
        }
        total.set(response.meta.total);
        lastPage.set(response.meta.last_page);
        currentPage.set(response.meta.current_page);
        loading.set(false);
      },
      error: () => {
        if (mine !== generation) {
          return;
        }
        failed.set(true);
        loading.set(false);
      },
    });
  }

  function reset(): void {
    generation++;
    inflight?.unsubscribe();
    items.set([]);
    first.set(null);
    total.set(0);
    currentPage.set(0);
    lastPage.set(1);
    failed.set(false);
    loading.set(false);
    loadMore();
  }

  function retry(): void {
    failed.set(false);
    loadMore();
  }

  return { items, first, total, loading, failed, hasMore, idle, loadMore, reset, retry };
}
