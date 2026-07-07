import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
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
