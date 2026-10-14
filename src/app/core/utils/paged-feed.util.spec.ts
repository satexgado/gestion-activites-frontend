import { Subject, of, throwError } from 'rxjs';
import { PaginatedResponse } from '../models/common/pagination.model';
import { createPagedFeed } from './paged-feed.util';

const page = (n: number, last: number, data: number[], total = 5): PaginatedResponse<number> => ({
  data,
  meta: { current_page: n, last_page: last, per_page: 2, total },
});

describe('createPagedFeed', () => {
  it('loads the first page on reset and appends the following ones until the end', () => {
    const pages = [page(1, 3, [1, 2]), page(2, 3, [3, 4]), page(3, 3, [5])];
    const requested: number[] = [];
    const feed = createPagedFeed<number>((p) => {
      requested.push(p);
      return of(pages[p - 1]);
    });

    feed.reset();
    expect(feed.items()).toEqual([1, 2]);
    expect(feed.hasMore()).toBe(true);

    feed.loadMore();
    feed.loadMore();
    expect(feed.items()).toEqual([1, 2, 3, 4, 5]);
    expect(feed.total()).toBe(5);
    expect(feed.hasMore()).toBe(false);
    expect(feed.idle()).toBe(true);

    feed.loadMore();
    expect(requested).toEqual([1, 2, 3]);
  });

  it('keeps the whole first response for what rides along with the rows, and drops it on reset', () => {
    const feed = createPagedFeed<number, PaginatedResponse<number> & { extra: string }>((p) => of({ ...page(p, 2, [p]), extra: 'total row' }));

    feed.reset();
    feed.loadMore();
    expect(feed.first()?.extra).toBe('total row');
    expect(feed.first()?.meta.current_page).toBe(1);

    feed.reset();
    expect(feed.items()).toEqual([1]);
  });

  it('does not fire a second request while one is in flight', () => {
    const answer = new Subject<PaginatedResponse<number>>();
    let calls = 0;
    const feed = createPagedFeed<number>(() => {
      calls++;
      return answer;
    });

    feed.reset();
    feed.loadMore();
    feed.loadMore();

    expect(calls).toBe(1);
    expect(feed.loading()).toBe(true);
  });

  it('ignores the late answer of a query that was replaced by a reset', () => {
    const slow = new Subject<PaginatedResponse<number>>();
    let first = true;
    const feed = createPagedFeed<number>(() => {
      if (first) {
        first = false;
        return slow;
      }
      return of(page(1, 1, [9], 1));
    });

    feed.reset();
    feed.reset();
    slow.next(page(1, 1, [1, 2], 2));

    expect(feed.items()).toEqual([9]);
    expect(feed.total()).toBe(1);
  });

  it('stops on an error, then retries from the same page', () => {
    let fail = true;
    const feed = createPagedFeed<number>(() => (fail ? throwError(() => new Error('x')) : of(page(1, 1, [1], 1))));

    feed.reset();
    expect(feed.failed()).toBe(true);
    expect(feed.idle()).toBe(true);

    feed.loadMore();
    expect(feed.items()).toEqual([]);

    fail = false;
    feed.retry();
    expect(feed.items()).toEqual([1]);
    expect(feed.failed()).toBe(false);
  });
});
