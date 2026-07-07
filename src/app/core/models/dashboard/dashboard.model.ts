import { DossierStatus } from '../dossier/dossier.model';

export interface DossierStatusCount {
  status: DossierStatus;
  count: number;
}

/** Aggregate figures shown on the dashboard overview. */
export interface DashboardSummary {
  totalDossiers: number;
  totalClients: number;
  totalVehicles: number;
  dossiersByStatus: DossierStatusCount[];
}
