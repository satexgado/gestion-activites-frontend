import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { Dossier, DossierDocument } from '../../../core/models/dossier/dossier.model';
import { BaseFilter } from '../../../core/models/common/base-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

/**
 * Client-portal dossier access — resourcePath happens to make BaseApiService
 * fit here (unlike DossierWorkflowService), since /portal/dossiers is a real
 * scoped collection, just automatically filtered server-side to the
 * authenticated client's own client_id.
 */
@Injectable({ providedIn: 'root' })
export class PortalDossierService extends BaseApiService {
  protected readonly resourcePath = 'portal/dossiers';

  list(filter?: BaseFilter): Observable<PaginatedResponse<Dossier>> {
    return this.getList<Dossier>(filter);
  }

  get(id: number): Observable<Dossier> {
    return this.getOne<Dossier>(id);
  }

  createOne(payload: { vehicleId: number; processTemplateId: number }): Observable<Dossier> {
    return this.create<Dossier>(payload);
  }

  uploadDocument(dossierId: number, documentId: number, file: File): Observable<DossierDocument> {
    const formData = new FormData();
    formData.append('fichier', file);
    return this.http.post<DossierDocument>(`${this.url(dossierId)}/documents/${documentId}/upload`, formData);
  }

  cancel(id: number): Observable<Dossier> {
    return this.http.post<Dossier>(`${this.url(id)}/cancel`, {});
  }
}
