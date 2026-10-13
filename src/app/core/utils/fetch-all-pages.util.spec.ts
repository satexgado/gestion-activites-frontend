import { firstValueFrom, of } from 'rxjs';
import { PaginatedResponse } from '../models/common/pagination.model';
import { fetchAllPages } from './fetch-all-pages.util';

const page = (n: number, last: number, data: number[]): PaginatedResponse<number> => ({
  data,
  meta: { current_page: n, last_page: last, per_page: 2, total: 5 },
});

describe('fetchAllPages', () => {
  it('returns the single page when there is only one', async () => {
    expect(await firstValueFrom(fetchAllPages(() => of(page(1, 1, [1, 2]))))).toEqual([1, 2]);
  });

  it('concatenates every page in order and requests each exactly once', async () => {
    const pages = [page(1, 3, [1, 2]), page(2, 3, [3, 4]), page(3, 3, [5])];
    const requested: number[] = [];
    const result = await firstValueFrom(
      fetchAllPages((p) => {
        requested.push(p);
        return of(pages[p - 1]);
      })
    );
    expect(result).toEqual([1, 2, 3, 4, 5]);
    expect(requested).toEqual([1, 2, 3]);
  });

  it('stops at the safety limit if the server never reports a last page', async () => {
    const requested: number[] = [];
    const result = await firstValueFrom(
      fetchAllPages((p) => {
        requested.push(p);
        return of(page(p, 999, [p]));
      }, 4)
    );
    expect(requested).toEqual([1, 2, 3, 4]);
    expect(result).toEqual([1, 2, 3, 4]);
  });
});
