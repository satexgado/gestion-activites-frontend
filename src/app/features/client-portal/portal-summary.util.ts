import { Dossier, DossierStatus } from '../../core/models/dossier/dossier.model';

/** Dossiers still being handled — everything that is neither finished nor cancelled/rejected. */
export function isOngoing(dossier: Pick<Dossier, 'clientState'>): boolean {
  return dossier.clientState === 'en_cours';
}

/** The sentence under the greeting on "Vue d'ensemble": how many démarches are under way. */
export function overviewSummary(dossiers: Dossier[]): string {
  const ongoing = dossiers.filter(isOngoing).length;
  if (ongoing === 0) {
    return dossiers.length === 0
      ? "Vous n'avez encore aucune démarche avec l'agence."
      : 'Aucune démarche en cours : toutes vos démarches sont terminées.';
  }
  return `Vous avez ${ongoing} ${ongoing > 1 ? 'démarches en cours' : 'démarche en cours'}.`;
}

export interface OverviewKpis {
  /** Still to pay on the dossiers that are not cancelled / rejected, and on how many of them. */
  resteAPayer: number;
  resteDossiers: number;
  enCours: number;
  /** Among the ones under way: those whose status says the agency is waiting on the client. */
  enAttenteClient: number;
  /** Everything paid so far, whatever the dossier's state. */
  dejaPaye: number;
  terminees: number;
  total: number;
  vehicules: number;
}

/** The four figures of "Vue d'ensemble" — derived from the client's dossiers (money fields already served to the portal). */
export function overviewKpis(dossiers: Dossier[], vehicleCount: number): OverviewKpis {
  const billable = dossiers.filter((d) => d.clientState !== 'annule');
  const ongoing = dossiers.filter(isOngoing);
  return {
    resteAPayer: billable.reduce((sum, d) => sum + (d.resteDue ?? 0), 0),
    resteDossiers: billable.filter((d) => (d.resteDue ?? 0) > 0).length,
    enCours: ongoing.length,
    enAttenteClient: ongoing.filter((d) => d.statut === DossierStatus.EnAttenteClient).length,
    dejaPaye: dossiers.reduce((sum, d) => sum + (d.totalPaye ?? 0), 0),
    terminees: dossiers.filter((d) => d.clientState === 'termine').length,
    total: dossiers.length,
    vehicules: vehicleCount,
  };
}

const plural = (n: number, one: string, many: string): string => `${n} ${n > 1 ? many : one}`;

/** The small line under each figure. */
export function kpiHints(kpis: OverviewKpis): { reste: string; enCours: string; paye: string; terminees: string } {
  return {
    reste: kpis.resteDossiers > 0 ? `sur ${plural(kpis.resteDossiers, 'dossier', 'dossiers')}, à régler à l'agence` : 'rien à régler',
    enCours: kpis.enAttenteClient > 0 ? `dont ${kpis.enAttenteClient} en attente de vous` : "prises en charge par l'agence",
    paye: 'toutes démarches confondues',
    terminees: `sur ${kpis.total} au total · ${plural(kpis.vehicules, 'véhicule', 'véhicules')}`,
  };
}
