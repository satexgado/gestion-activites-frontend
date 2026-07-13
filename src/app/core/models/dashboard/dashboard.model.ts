import { Dossier, DossierStatus } from '../dossier/dossier.model';

export interface DossierStatusCount {
  status: DossierStatus;
  count: number;
}

/** Aggregate figures shown on the dashboard overview. */
export interface DashboardSummary {
  totalDossiers: number;
  /** Dossiers not in a final state (finalisé/annulé) — same definition as the `/dossiers` list's `status=active` filter. */
  activeDossiers: number;
  /** % change in dossiers created this month vs. last month. Null when there's no prior-month data to compare against. */
  dossiersTrendPercent: number | null;
  totalClients: number;
  newClientsThisMonth: number;
  totalVehicles: number;
  dossiersByStatus: DossierStatusCount[];
  /** Oldest dossiers currently awaiting a client or admin action, for the "priority" queue. */
  priorityDossiers: Dossier[];
  /** Getting-started checklist signals (GettingStartedChecklistComponent) — data-driven, no manual checkbox state. */
  hasDocumentType: boolean;
  hasDownloadedTemplate: boolean;
  hasUsedStatistics: boolean;
}
