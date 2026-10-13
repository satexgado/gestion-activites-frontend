import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { fetchAllPages } from '../../../core/utils/fetch-all-pages.util';
import { BaseApiService } from '../../../core/services/http/base-api.service';
import { ClientDossierState, Dossier } from '../../../core/models/dossier/dossier.model';
import { BaseFilter } from '../../../core/models/common/base-filter.model';
import { PaginatedResponse } from '../../../core/models/common/pagination.model';

export interface PortalDossierFilter extends BaseFilter {
  vehicle_id?: number;
  /** Reference, démarche, plate, make/model. */
  search?: string;
  state?: ClientDossierState;
  /** Default 'recent'. */
  order?: 'recent' | 'ancien';
}

/** Dossier counts behind the state chips — computed server-side over the client's dossiers (vehicle + search applied, state ignored). */
export interface PortalDossierCounts {
  tous: number;
  en_cours: number;
  termine: number;
  annule: number;
}

export type PortalDossierPage = PaginatedResponse<Dossier> & { meta: PaginatedResponse<Dossier>['meta'] & { counts: PortalDossierCounts } };

/** Average processing time of finalized dossiers for one process template (all clients, aggregate only). */
export interface AverageDuration {
  processTemplateId: number;
  avgDays: number;
  sampleSize: number;
}

/** Client-portal dossier access — read-only, automatically filtered server-side to the authenticated client's own client_id. */
@Injectable({ providedIn: 'root' })
export class PortalDossierService extends BaseApiService {
  protected readonly resourcePath = 'portal/dossiers';

  list(filter?: PortalDossierFilter): Observable<PortalDossierPage> {
    return this.getList<Dossier>(filter) as Observable<PortalDossierPage>;
  }

  /**
   * Every dossier of the client — all pages. For screens that cross dossiers with vehicles / titulaires / files
   * (a bare per_page=100 silently dropped anything past the 100th). "Mes dossiers" pages instead (infinite scroll).
   */
  listAll(): Observable<Dossier[]> {
    return fetchAllPages((page) => this.getList<Dossier>({ per_page: 100, page }));
  }

  get(id: number): Observable<Dossier> {
    return this.getOne<Dossier>(id, { skipErrorHandling: true });
  }

  averageDurations():Observable<{ data: AverageDuration[] }> {
    return this.http.get<{ data: AverageDuration[] }>(`${this.resourceUrl()}/average-durations`);
  }
}
