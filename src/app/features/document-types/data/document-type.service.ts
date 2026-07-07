import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { DocumentType } from '../../../core/models/document-type/document-type.model';
import { DocumentTypeFilter } from '../../../core/models/document-type/document-type-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class DocumentTypeService extends BaseApiService {
  protected readonly resourcePath = 'document-types';

  list(filter?: DocumentTypeFilter): Observable<PaginatedResponse<DocumentType>> {
    return this.getList<DocumentType>(filter);
  }

  get(id: number): Observable<DocumentType> {
    return this.getOne<DocumentType>(id);
  }

  createOne(payload: Partial<DocumentType>): Observable<DocumentType> {
    return this.create<DocumentType>(payload);
  }

  updateOne(id: number, payload: Partial<DocumentType>): Observable<DocumentType> {
    return this.update<DocumentType>(id, payload);
  }

  delete(id: number): Observable<void> {
    return this.remove(id);
  }
}
