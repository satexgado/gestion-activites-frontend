import { DatePipe } from '@angular/common';
import { ProcessStepView } from '../../design-system/ui/ds-process-stepper/ds-process-stepper.component';
import { DossierEvent, DossierProcessTemplateSummary, DossierStatus } from '../models/dossier/dossier.model';
import { formatStepDate } from './date-format.util';

/** One étape of a dossier's own frozen etapes_snapshot (see DossierProcessTemplateSummary). */
type DossierStep = DossierProcessTemplateSummary['etapes'][number];

/** Only the fields the stepper actually needs — satisfied by both `Dossier` and `OfflineDossier`
 * (the money-redacted offline snapshot, see dossier-offline-redact.util.ts) without a runtime
 * type-guard branch, matching the original inline computed's behavior exactly (worked the same
 * whether the loaded dossier came from the network or the offline cache). */
export interface DossierWithProcessSteps {
  processTemplate?: DossierProcessTemplateSummary;
  historique: DossierEvent[];
  etapeCourante: string;
  statut: DossierStatus;
  dateCreation: string;
}

/** Step state for the process tracker — derived from etapeCourante's position in the template,
 * not stored separately. Extracted from dossier-detail.component.ts's original stepState() so
 * Poste de travail's detail panel/sheet can render the exact same `ds-process-stepper` input
 * without duplicating this logic. */
function stepState(dossier: DossierWithProcessSteps, template: DossierProcessTemplateSummary, step: DossierStep, index: number): ProcessStepView['state'] {
  const currentIndex = template.etapes.findIndex((s) => s.code === dossier.etapeCourante);

  if (dossier.statut === 'annule' || dossier.statut === 'rejete') {
    return index <= currentIndex ? 'done' : 'cancelled';
  }
  if (dossier.statut === 'finalise') {
    return 'done';
  }
  if (index < currentIndex) {
    return 'done';
  }
  if (index === currentIndex) {
    return 'current';
  }
  return 'upcoming';
}

/** Reached-on event for a step: the creation event for the first step, otherwise the matching
 * "etape" event, if the dossier has already reached it. */
function stepEvent(dossier: DossierWithProcessSteps, step: DossierStep, index: number): { createdAt: string; auteur?: string; auteurId?: number | null } | null {
  if (index === 0) {
    const creation = dossier.historique.find((e) => e.type === 'creation');
    return creation ?? { createdAt: dossier.dateCreation, auteur: '' };
  }
  return [...dossier.historique].reverse().find((e) => e.type === 'etape' && e.libelle.includes(step.label)) ?? null;
}

/** Combines stepState()/stepEvent() into the view-ready shape `ds-process-stepper` renders —
 * shared between dossier-detail (vertical layout) and Poste de travail's detail panel/sheet. */
export function buildProcessSteps(dossier: DossierWithProcessSteps, datePipe: DatePipe): ProcessStepView[] {
  const template = dossier.processTemplate;
  if (!template) {
    return [];
  }
  return template.etapes.map((step, i) => {
    const state = stepState(dossier, template, step, i);
    const event = stepEvent(dossier, step, i);
    let meta: string | undefined;
    let auteurId: number | null | undefined;
    let auteurName: string | undefined;
    if (state === 'done' && event) {
      meta = formatStepDate(event.createdAt, datePipe) ?? undefined;
      auteurId = event.auteurId;
      auteurName = event.auteur || undefined;
    } else if (state === 'current' && event) {
      meta = `En cours depuis le ${formatStepDate(event.createdAt, datePipe)}`;
    } else if (state === 'current') {
      // No matching historique event to date it precisely (e.g. étape reached without a
      // recorded transition) — still the current étape, so say so rather than falling through
      // to the 'upcoming' wording below.
      meta = 'Étape en cours';
    } else if (state === 'cancelled') {
      meta = 'Non atteinte — dossier annulé';
    } else {
      meta = 'À venir';
    }
    return { label: step.label, state, meta, auteurId, auteurName };
  });
}
