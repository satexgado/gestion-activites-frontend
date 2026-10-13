import { Dossier, DossierStatus } from '../models/dossier/dossier.model';

const TERMINAL_STATUSES: DossierStatus[] = [DossierStatus.Finalise, DossierStatus.Annule, DossierStatus.Rejete];

/** A non-terminal dossier older than this many days is "en retard" — the one definition used by the list rows/cards and the Par action queues. */
export const LATE_AFTER_DAYS = 30;

/** Whole days elapsed since an ISO date (0 for a missing/invalid date). */
export function daysSince(isoDate: string | null | undefined): number {
  const time = isoDate ? new Date(isoDate).getTime() : NaN;
  return Number.isNaN(time) ? 0 : Math.max(0, Math.floor((Date.now() - time) / 86_400_000));
}

export interface DossierRowView {
  isThirdPartyTitulaire: boolean;
  stepTotal: number;
  stepFilledCount: number;
  stepCurrentLabel: string;
  joursDepuisCreation: number;
  isLate: boolean;
  gaugeTone: 'accent' | 'danger' | 'neutral';
}

/** Derived display fields shared by the desktop row and the mobile card — same source dossier,
 * same computations, so the two never drift (see plan doc: never a duplicated-for-mobile logic). */
export function dossierRowView(dossier: Dossier): DossierRowView {
  const steps = [...(dossier.processTemplate?.etapes ?? [])].sort((a, b) => a.ordre - b.ordre);
  const currentIndex = steps.findIndex((s) => s.code === dossier.etapeCourante);
  const isFinal = dossier.statut === DossierStatus.Finalise;
  const stepFilledCount = isFinal ? steps.length : currentIndex === -1 ? 0 : currentIndex + 1;
  const stepCurrentLabel = isFinal ? 'Finalisé' : currentIndex >= 0 ? steps[currentIndex].label : '—';

  const joursDepuisCreation = Math.floor((Date.now() - new Date(dossier.dateCreation).getTime()) / 86_400_000);
  const isLate = joursDepuisCreation > LATE_AFTER_DAYS && !TERMINAL_STATUSES.includes(dossier.statut);

  let gaugeTone: DossierRowView['gaugeTone'] = 'accent';
  if (dossier.statut === DossierStatus.Annule || dossier.statut === DossierStatus.Rejete) {
    gaugeTone = 'neutral';
  } else if (isLate) {
    gaugeTone = 'danger';
  }

  return {
    isThirdPartyTitulaire: !!dossier.vehicle?.titulaire,
    stepTotal: steps.length,
    stepFilledCount,
    stepCurrentLabel,
    joursDepuisCreation,
    isLate,
    gaugeTone,
  };
}
