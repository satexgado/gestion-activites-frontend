import { Observable, expand, map, reduce } from 'rxjs';
import { PaginatedResponse } from '../models/common/pagination.model';

/**
 * Loads every page of a paginated list (for option lists that must be complete, such as a "Client" filter) and
 * concatenates them. The server caps `per_page` at 100, so a bare `per_page: 100` silently drops the rest.
 * `maxPages` is a safety net against a server that never reports a last page.
 */
export function fetchAllPages<T>(fetchPage: (page: number) => Observable<PaginatedResponse<T>>, maxPages = 50): Observable<T[]> {
  return fetchPage(1).pipe(
    expand((response) => (response.meta.current_page < response.meta.last_page && response.meta.current_page < maxPages ? fetchPage(response.meta.current_page + 1) : [])),
    map((response) => response.data),
    reduce((all, data) => [...all, ...data], [] as T[])
  );
}
