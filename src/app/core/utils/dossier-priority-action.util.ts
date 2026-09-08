import { Dossier, DossierStatus, DocumentStatus } from '../models/dossier/dossier.model';
import { formatFcfa } from './currency.util';

/** Dossier statuses that never advance further on their own — see Dossier::scopeActive() backend-side. */
const TERMINAL_STATUSES: DossierStatus[] = [DossierStatus.Annule, DossierStatus.Rejete];

/**
 * Missing/pending-validation counts scoped to what's actually relevant right now — mirrors
 * DossierWorkflowController::ensureRequiredDocumentsProvided() (étape-agnostic requirements only
 * count once finalizing) rather than counting every manquant/en_attente document across the
 * whole dossier regardless of étape. Two data sources, chosen by what's actually loaded:
 * - Full `documents` array (dossier-detail-content, once loaded via DossierController::show()) —
 *   the precise, étape-scoped count, same logic as dossier-detail's own missingRequiredDocuments.
 * - `documentsManquantsCount`/`documentsAValiderCount` (list rows, DossierController::index()'s
 *   withCount — never étape-scoped, a dossier-wide approximation) — used only when `documents`
 *   hasn't been loaded yet (a paginated list can't afford to eager-load full documents per row).
 */
function relevantDocumentCounts(dossier: Dossier): { missing: number; toValidate: number } {
  if (dossier.documents.length === 0) {
    return { missing: dossier.documentsManquantsCount ?? 0, toValidate: dossier.documentsAValiderCount ?? 0 };
  }
  const steps = [...(dossier.processTemplate?.etapes ?? [])].sort((a, b) => a.ordre - b.ordre);
  const currentIndex = steps.findIndex((s) => s.code === dossier.etapeCourante);
  const isFinalizing = currentIndex === -1 || currentIndex === steps.length - 1;
  const relevant = dossier.documents.filter(
    (d) => d.obligatoire && (d.etapeCode === dossier.etapeCourante || (isFinalizing && !d.etapeCode))
  );
  return {
    missing: relevant.filter((d) => d.statut === DocumentStatus.Manquant || d.statut === DocumentStatus.Rejete).length,
    toValidate: relevant.filter((d) => d.statut === DocumentStatus.EnAttente).length,
  };
}

export type DossierPriorityActionId =
  | 'rouvrir'
  | 'advance'
  | 'confirmPrix'
  | 'renseignerTitulaire'
  | 'validerPieces'
  | 'ajouterPiece'
  | 'enregistrerPaiement'
  | 'telechargerFacture';

export type DossierPriorityTone = 'accent' | 'warning' | 'danger' | 'success' | 'neutral';

export interface DossierPriorityAction {
  action: DossierPriorityActionId;
  label: string;
  icon: string;
  tone: DossierPriorityTone;
  why: string;
  /** True once the dossier has genuinely nothing left to do (matches the mockup's `done` flag —
   * used to soften the button's visual weight instead of styling it as an open task). */
  done?: boolean;
}

/**
 * Port of the reference mockup's `ladder()` — the only piece of real business logic worth
 * reusing from poste-de-travail.html/-mobile.html (see plan doc). Same cascade order, but every
 * branch now reads real Dossier fields (relevantDocumentCounts() below, vehicle.titulaire,
 * prix === null as the "not yet defined" sentinel — see financial-status.util.ts) instead of the
 * mockup's hardcoded per-dossier arrays. Safe to call on both a list row (abbreviated shape) and
 * a fully-loaded dossier (detail panel/sheet) — see relevantDocumentCounts().
 */
export function dossierPriorityAction(dossier: Dossier): DossierPriorityAction {
  if (TERMINAL_STATUSES.includes(dossier.statut)) {
    return {
      action: 'rouvrir',
      label: 'Rouvrir le dossier',
      icon: 'fas fa-undo',
      tone: 'neutral',
      why: `Ce dossier est ${dossier.statut === DossierStatus.Annule ? 'annulé' : 'rejeté'} — le rouvrir permet de le réaffecter à une étape en cours.`,
    };
  }

  // Pièces à valider/manquantes priment sur "Brouillon" : un dossier fraîchement créé (toujours
  // en Brouillon, voir CreateDossierAction) qui a besoin d'une pièce pour passer à l'étape
  // suivante doit le signaler, pas juste inviter à avancer.
  const { missing, toValidate } = relevantDocumentCounts(dossier);

  if (toValidate > 0) {
    return {
      action: 'validerPieces',
      label: toValidate > 1 ? `Valider ${toValidate} pièces` : 'Valider la pièce',
      icon: 'fas fa-check-double',
      tone: 'accent',
      why: `${toValidate} pièce${toValidate > 1 ? 's ont' : ' a'} été déposée${toValidate > 1 ? 's' : ''} et attend${toValidate > 1 ? 'ent' : ''} d'être contrôlée${toValidate > 1 ? 's' : ''}.`,
    };
  }

  if (missing > 0) {
    return {
      action: 'ajouterPiece',
      label: missing > 1 ? `Ajouter ${missing} pièces` : 'Ajouter la pièce manquante',
      icon: 'fas fa-file-upload',
      tone: 'warning',
      why: `${missing} pièce${missing > 1 ? 's' : ''} obligatoire${missing > 1 ? 's' : ''} manque${missing > 1 ? 'nt' : ''} encore pour cette étape.`,
    };
  }

  if (dossier.statut === DossierStatus.Brouillon) {
    return {
      action: 'advance',
      label: 'Étape suivante',
      icon: 'fas fa-arrow-right',
      tone: 'accent',
      why: "Ce dossier est encore en brouillon — passez-le à l'étape suivante pour démarrer son traitement.",
    };
  }

  if (dossier.prix === null) {
    return {
      action: 'confirmPrix',
      label: 'Confirmer le prix',
      icon: 'fas fa-tag',
      tone: 'warning',
      why: 'Aucun prix défini. Tant qu\'il manque, aucun paiement ne peut être enregistré.',
    };
  }

  const needsTitulaire = dossier.processTemplate?.code === 'chgt_titulaire' && !dossier.vehicle?.titulaire;
  if (needsTitulaire) {
    return {
      action: 'renseignerTitulaire',
      label: 'Renseigner le titulaire',
      icon: 'fas fa-user-tag',
      tone: 'warning',
      why: "Ce changement de titulaire n'a pas encore de titulaire tiers renseigné sur le véhicule.",
    };
  }

  if (dossier.statut === DossierStatus.Finalise) {
    if (dossier.resteDue > 0) {
      return {
        action: 'enregistrerPaiement',
        label: 'Enregistrer un paiement',
        icon: 'fas fa-hand-holding-usd',
        tone: 'warning',
        why: `Il reste ${formatFcfa(dossier.resteDue)} à encaisser sur ce dossier finalisé.`,
      };
    }
    return {
      action: 'telechargerFacture',
      label: 'Télécharger la facture',
      icon: 'fas fa-file-invoice',
      tone: 'neutral',
      why: 'Ce dossier est finalisé et soldé.',
      done: true,
    };
  }

  return {
    action: 'advance',
    label: 'Étape suivante',
    icon: 'fas fa-arrow-right',
    tone: 'accent',
    why: "Toutes les pièces obligatoires de l'étape en cours sont validées — le dossier peut avancer.",
  };
}
