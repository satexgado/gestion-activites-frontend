import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { DashboardSummary } from '../../../core/models/dashboard/dashboard.model';
import { ActivityLog } from '../../../core/models/admin/activity-log.model';
import type { SparklinePoint } from '../../../shared/ui/sparkline/sparkline.component';
import type { MoneySparklinePoint } from '../../../shared/ui/money-sparkline/money-sparkline.component';

export interface AgentDepenseRow {
  agentId: number;
  agentName: string;
  montant: number;
  count: number;
}

export interface AgedBalanceTranche {
  tranche: string;
  montant: number;
  count: number;
}

export interface TopClientRow {
  clientId: number;
  clientName: string;
  resteDu: number;
  since: string | null;
}

export interface OutlierDepenseRow {
  id: number;
  libelle: string;
  montant: number;
  moyenneLibelle: number;
  dossierId: number;
  dossierReference: string | null;
  dateDepense: string;
}

export interface FinancesDailySums {
  facture: MoneySparklinePoint[];
  encaisse: MoneySparklinePoint[];
  depense: MoneySparklinePoint[];
}

export interface RelanceRow {
  dossierId: number;
  reference: string;
  clientId: number;
  clientName: string;
  clientTelephone: string | null;
  resteDu: number;
  joursDeRetard: number;
}

export interface EcheanceRow {
  vehicleId: number;
  immatriculation: string | null;
  marque: string | null;
  modele: string | null;
  clientId: number | null;
  clientName: string | null;
  documentTypeLabel: string;
  dateExpiration: string;
  joursRestants: number;
}

export interface CoherenceRow {
  templateId: number;
  templateLabel: string;
  alerts: string[];
}

/** Single aggregate endpoint, not a REST collection — doesn't fit BaseApiService's resourcePath shape. */
@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.apiUrl}/dashboard/summary`);
  }

  /** "Volume de dossiers" sparkline widget — same shape as ActivityLogService.dailyCounts(). */
  dossiersDailyCounts(): Observable<SparklinePoint[]> {
    return this.http
      .get<{ data: SparklinePoint[] }>(`${this.apiUrl}/dashboard/dossiers-daily-counts`)
      .pipe(map((response) => response.data));
  }

  /** "Dépenses par agent" widget. */
  depensesByAgent(): Observable<AgentDepenseRow[]> {
    return this.http
      .get<{ data: AgentDepenseRow[] }>(`${this.apiUrl}/dashboard/depenses-by-agent`)
      .pipe(map((response) => response.data));
  }

  /** "Balance âgée" widget. */
  balanceAgee(): Observable<AgedBalanceTranche[]> {
    return this.http
      .get<{ data: AgedBalanceTranche[] }>(`${this.apiUrl}/dashboard/balance-agee`)
      .pipe(map((response) => response.data));
  }

  /** "Top 5 clients par encours" widget. */
  topClients(): Observable<TopClientRow[]> {
    return this.http.get<{ data: TopClientRow[] }>(`${this.apiUrl}/dashboard/top-clients`).pipe(map((response) => response.data));
  }

  /** "Dépenses hors normes" widget. */
  outlierDepenses(): Observable<OutlierDepenseRow[]> {
    return this.http
      .get<{ data: OutlierDepenseRow[] }>(`${this.apiUrl}/dashboard/outlier-depenses`)
      .pipe(map((response) => response.data));
  }

  /** Combined daily series (widgets 6-9: Encaissé vs facturé + the 3 individual sparklines) — one fetch serves all four. */
  financesDailySums(): Observable<FinancesDailySums> {
    return this.http.get<FinancesDailySums>(`${this.apiUrl}/dashboard/finances-daily`);
  }

  /** "Relances à faire" widget. */
  relancesAFaire(): Observable<RelanceRow[]> {
    return this.http.get<{ data: RelanceRow[] }>(`${this.apiUrl}/dashboard/relances-a-faire`).pipe(map((response) => response.data));
  }

  /** "Échéances documents à venir (vue agence)" widget. */
  echeancesAVenir(): Observable<EcheanceRow[]> {
    return this.http.get<{ data: EcheanceRow[] }>(`${this.apiUrl}/dashboard/echeances-a-venir`).pipe(map((response) => response.data));
  }

  /** "Cohérence des modèles de processus" widget. */
  coherenceModeles(): Observable<CoherenceRow[]> {
    return this.http
      .get<{ data: CoherenceRow[] }>(`${this.apiUrl}/dashboard/coherence-modeles-processus`)
      .pipe(map((response) => response.data));
  }

  /** "Mon activité récente" widget. */
  myActivity(): Observable<ActivityLog[]> {
    return this.http.get<{ data: ActivityLog[] }>(`${this.apiUrl}/dashboard/my-activity`).pipe(map((response) => response.data));
  }
}
