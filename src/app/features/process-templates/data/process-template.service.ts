import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { ProcessTemplate } from '../../../core/models/process-template/process-template.model';
import { ProcessTemplateFilter } from '../../../core/models/process-template/process-template-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class ProcessTemplateService extends BaseApiService {
  protected readonly resourcePath = 'process-templates';

  list(filter?: ProcessTemplateFilter): Observable<PaginatedResponse<ProcessTemplate>> {
    return this.getList<ProcessTemplate>(filter);
  }

  /** Anchoring/contrast: most-used template first (real dossier counts, already returned by
   * list()'s `dossiersCount`), alphabetical among ties/never-used ones — not a re-sort by
   * price or manipulation, just a more relevant reference point than raw alphabetical order. */
  listSortedByUsage(filter?: ProcessTemplateFilter): Observable<ProcessTemplate[]> {
    return this.list(filter).pipe(
      map((response) =>
        [...response.data].sort((a, b) => {
          const countDiff = (b.dossiersCount ?? 0) - (a.dossiersCount ?? 0);
          return countDiff !== 0 ? countDiff : a.label.localeCompare(b.label);
        })
      )
    );
  }

  get(id: number): Observable<ProcessTemplate> {
    return this.getOne<ProcessTemplate>(id);
  }

  createOne(payload: Partial<ProcessTemplate>): Observable<ProcessTemplate> {
    return this.create<ProcessTemplate>(payload);
  }

  updateOne(id: number, payload: Partial<ProcessTemplate>): Observable<ProcessTemplate> {
    return this.update<ProcessTemplate>(id, payload);
  }

  delete(id: number): Observable<void> {
    return this.remove(id);
  }
}
