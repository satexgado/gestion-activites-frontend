import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ChartFormData, ChartSeries } from '../../../core/models/common/chart.model';

interface AnalyticsResponseEntry {
  libelle: string;
  couleur: string;
  type: ChartSeries['type'];
  data: { libelle: string; data: number }[];
}

/** POSTs a chart-builder query to the aggregate dossier-analytics endpoint — a sub-resource action, not resourcePath CRUD, so this doesn't extend BaseApiService (same reasoning as DossierWorkflowService). */
@Injectable({ providedIn: 'root' })
export class DossierAnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  analyze(payload: ChartFormData): Observable<ChartSeries[]> {
    return this.http
      .post<AnalyticsResponseEntry[]>(`${this.apiUrl}/dossiers/analyses`, payload)
      .pipe(
        map((entries) =>
          entries.map((entry) => ({
            label: entry.libelle,
            color: entry.couleur,
            type: entry.type,
            points: entry.data.map((d) => ({ label: d.libelle, value: d.data })),
          }))
        )
      );
  }
}
