import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { Dossier } from '../../../core/models/dossier/dossier.model';

/** The four key figures of "Vue d'ensemble", computed by the server in SQL (exact whatever the number of dossiers). */
export interface PortalKpis {
  resteAPayer: number;
  /** Dossiers (not cancelled / rejected) on which something is still owed. */
  resteDossiers: number;
  enCours: number;
  /** Among the ones under way: those whose status says the agency is waiting on the client. */
  enAttenteClient: number;
  dejaPaye: number;
  terminees: number;
  total: number;
}

/** One vehicle that has at least one dossier: its counts and its latest démarche under way. */
export interface PortalVehicleSummary {
  vehicleId: number;
  ongoing: number;
  finished: number;
  current: Dossier | null;
}

export interface PortalSummary {
  kpis: PortalKpis;
  vehicles: PortalVehicleSummary[];
}

/** Client-portal overview data — read-only, always scoped server-side to the authenticated client. */
@Injectable({ providedIn: 'root' })
export class PortalSummaryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  get(): Observable<PortalSummary> {
    return this.http.get<PortalSummary>(`${this.apiUrl}/portal/summary`);
  }
}
