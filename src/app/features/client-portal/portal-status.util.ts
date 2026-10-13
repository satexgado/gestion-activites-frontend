import { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';
import { ClientDossierState, Dossier, DossierStatus } from '../../core/models/dossier/dossier.model';

/** The chips of "Mes dossiers", in display order (the server computes `clientState` and the counts — see ClientDossierState). */
export const PORTAL_STATE_CHIPS: { value: ClientDossierState | ''; label: string }[] = [
  { value: '', label: 'Tous' },
  { value: 'en_cours', label: 'En cours' },
  { value: 'termine', label: 'Terminés' },
  { value: 'annule', label: 'Annulés ou rejetés' },
];

export interface PortalStateView {
  label: string;
  variant: DsBadgeVariant;
  /** Accent of the progress bar and card edge. */
  tone: 'accent' | 'success' | 'neutral';
}

const STATE_VIEWS: Record<ClientDossierState, PortalStateView> = {
  en_cours: { label: 'En cours', variant: 'info', tone: 'accent' },
  termine: { label: 'Terminé', variant: 'success', tone: 'success' },
  annule: { label: 'Annulé', variant: 'neutral', tone: 'neutral' },
};

/** Badge for a dossier — a rejected dossier reads "Rejeté" rather than the shared "Annulé" bucket. */
export function portalStateView(dossier: Pick<Dossier, 'clientState' | 'statut'>): PortalStateView {
  const view = STATE_VIEWS[dossier.clientState ?? 'en_cours'];
  return dossier.statut === DossierStatus.Rejete ? { ...view, label: 'Rejeté' } : view;
}

/** Sentence under a card's démarche label — what the client needs to know right now. */
export function portalHeadline(dossier: Pick<Dossier, 'clientState'>): string {
  switch (dossier.clientState) {
    case 'termine':
      return 'Votre démarche est terminée';
    case 'annule':
      return 'Cette démarche est clôturée';
    default:
      return "L'agence traite votre dossier";
  }
}

/** "Étape 3 sur 8" + the current étape's label — null without a template. */
export function stepProgress(dossier: Dossier): { index: number; total: number; label: string } | null {
  const steps = [...(dossier.processTemplate?.etapes ?? [])].sort((a, b) => a.ordre - b.ordre);
  if (steps.length === 0) {
    return null;
  }
  const found = steps.findIndex((s) => s.code === dossier.etapeCourante);
  const index = dossier.statut === DossierStatus.Finalise ? steps.length : found === -1 ? 0 : found + 1;
  return { index, total: steps.length, label: dossier.statut === DossierStatus.Finalise ? 'Terminé' : (steps[found]?.label ?? '—') };
}
