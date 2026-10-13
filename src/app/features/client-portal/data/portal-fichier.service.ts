import { Injectable } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { fetchAllPages } from '../../../core/utils/fetch-all-pages.util';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { Fichier, FichierFilter } from '../../../core/models/fichier/fichier.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

/**
 * Client-portal surface of the file library — /api/portal/fichiers, always scoped server-side to
 * the authenticated client's own client_id. Read-only: list, preview and download.
 */
@Injectable({ providedIn: 'root' })
export class PortalFichierService extends BaseApiService {
  protected readonly resourcePath = 'portal/fichiers';

  /** The client's whole library, every page — fetched once per session, shared by Documents and the dossier pieces' "Voir". */
  private readonly all$ = fetchAllPages((page) => this.getList<Fichier>({ per_page: 100, page })).pipe(shareReplay(1));

  list(filter?: FichierFilter): Observable<PaginatedResponse<Fichier>> {
    return this.getList<Fichier>(filter);
  }

  listAll(): Observable<Fichier[]> {
    return this.all$;
  }

  downloadUrl(id: number): string {
    return `${this.url(id)}/download`;
  }

  fetchBlob(id: number): Observable<Blob> {
    return this.http.get(this.downloadUrl(id), { responseType: 'blob' });
  }
}
