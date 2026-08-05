import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { SKIP_ERROR_HANDLING } from '../../../core/services/http/api-error.util';
import { Dossier } from '../../../core/models/dossier/dossier.model';
import { DossierFilter } from '../../../core/models/dossier/dossier.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

@Injectable({ providedIn: 'root' })
export class DossierService extends BaseApiService {
  protected readonly resourcePath = 'dossiers';

  list(filter?: DossierFilter): Observable<PaginatedResponse<Dossier>> {
    return this.getList<Dossier>(filter);
  }

  get(id: number): Observable<Dossier> {
    return this.getOne<Dossier>(id);
  }

  createOne(
    payload: { clientId: number; vehicleId: number; processTemplateId: number; prix?: number | null }
  ): Observable<Dossier> {
    return this.create<Dossier>(payload);
  }

  delete(id: number): Observable<void> {
    return this.remove(id);
  }

  /** Lightweight polling target for concurrent-edit detection (dossier-detail) — see
   * DossierController::updatedAt(). skipErrorHandling: a failed ping shouldn't toast. */
  getUpdatedAt(id: number): Observable<{ updatedAt: string }> {
    return this.http.get<{ updatedAt: string }>(`${this.url(id)}/updated-at`, {
      headers: { [SKIP_ERROR_HANDLING]: '1' },
    });
  }
}
