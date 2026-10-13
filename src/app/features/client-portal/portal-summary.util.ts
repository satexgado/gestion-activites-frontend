import { Dossier } from '../../core/models/dossier/dossier.model';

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
