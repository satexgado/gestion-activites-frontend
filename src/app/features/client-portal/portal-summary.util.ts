import { PortalKpis } from './data/portal-summary.service';

/** The sentence under the greeting on "Vue d'ensemble": how many démarches are under way. */
export function overviewSummary(enCours: number, total: number): string {
  if (enCours === 0) {
    return total === 0 ? "Vous n'avez encore aucune démarche avec l'agence." : 'Aucune démarche en cours : toutes vos démarches sont terminées.';
  }
  return `Vous avez ${enCours} ${enCours > 1 ? 'démarches en cours' : 'démarche en cours'}.`;
}

/** The server's key figures plus the number of vehicles — what the hints under each tile are written from. */
export type OverviewKpis = PortalKpis & { vehicules: number };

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
