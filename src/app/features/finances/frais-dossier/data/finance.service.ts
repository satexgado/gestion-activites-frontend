import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { DossierFilter } from '../../../../core/models/dossier/dossier.model';

export interface FraisDossierSummary {
  facture: { montant: number; count: number };
  encaisse: { montant: number };
  resteDu: { montant: number; count: number };
  dontEnRetard: { montant: number; count: number };
}

/** KPI aggregates for the "Frais de dossier" screen — the table itself reuses DossierService.list(). */
@Injectable({ providedIn: 'root' })
export class FinanceService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  summary(filter?: DossierFilter): Observable<FraisDossierSummary> {
    let params = new HttpParams();
    Object.entries(filter ?? {}).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    });

    return this.http.get<FraisDossierSummary>(`${this.apiUrl}/finances/frais-dossier/summary`, { params });
  }
}
