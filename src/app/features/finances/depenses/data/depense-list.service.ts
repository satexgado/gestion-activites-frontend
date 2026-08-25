import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { Depense } from '../../../../core/models/depense/depense.model';
import { PaginatedResponse } from '../../../../core/models/common/pagination.model';

export interface DepensesFilter {
  page?: number;
  per_page?: number;
  agent?: number;
  libelle?: string;
  search?: string;
  sort?: string;
  direction?: 'asc' | 'desc';
  month?: number;
  year?: number;
  date_from?: string;
  date_to?: string;
}

export interface DepensesSummary {
  depensesDuMois: { montant: number; count: number };
  margeDuMois: { montant: number; facture: number };
  coutMoyenParDossier: { montant: number; dossiersCount: number };
  postePrincipal: { libelle: string; montant: number; pourcentage: number } | null;
  repartitionParLibelle: { libelle: string; montant: number }[];
}

export interface DepensesByAgentRow {
  agentId: number;
  agentName: string;
  montant: number;
  count: number;
}

/** Standalone list/aggregate for the global "Dépenses" screen — distinct from
 * dossiers/data/depense.service.ts, which owns the nested create/delete/suggestions calls. */
@Injectable({ providedIn: 'root' })
export class DepenseListService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  private toParams(filter?: DepensesFilter): HttpParams {
    let params = new HttpParams();
    Object.entries(filter ?? {}).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return params;
  }

  list(filter?: DepensesFilter): Observable<PaginatedResponse<Depense>> {
    return this.http.get<PaginatedResponse<Depense>>(`${this.apiUrl}/depenses`, { params: this.toParams(filter) });
  }

  summary(filter?: DepensesFilter): Observable<DepensesSummary> {
    return this.http.get<DepensesSummary>(`${this.apiUrl}/depenses/summary`, { params: this.toParams(filter) });
  }

  byAgent(filter?: DepensesFilter): Observable<{ data: DepensesByAgentRow[] }> {
    return this.http.get<{ data: DepensesByAgentRow[] }>(`${this.apiUrl}/dashboard/depenses-by-agent`, {
      params: this.toParams(filter),
    });
  }

  /** Distinct expense labels — used to populate the "Poste de dépense" filter's option list, fetched once and unfiltered. */
  libelles(): Observable<{ data: string[] }> {
    return this.http.get<{ data: string[] }>(`${this.apiUrl}/depenses/libelles`);
  }
}
