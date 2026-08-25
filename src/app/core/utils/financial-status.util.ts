import { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';
import { FinancialStatus } from '../models/dossier/dossier.model';

/** Reuses the success/warning/danger vocabulary already used for dossier/document statuses — see status-variant.util.ts. */
export const FINANCIAL_STATUS_LABELS: Record<FinancialStatus, string> = {
  [FinancialStatus.Paye]: 'Payé',
  [FinancialStatus.PartiellementPaye]: 'Partiellement payé',
  [FinancialStatus.Impaye]: 'Impayé',
};

export function financialStatusVariant(status: FinancialStatus | string): DsBadgeVariant {
  switch (status) {
    case FinancialStatus.Paye:
      return 'success';
    case FinancialStatus.PartiellementPaye:
      return 'warning';
    case PRIX_NON_DEFINI:
      return 'neutral';
    default:
      return 'danger';
  }
}

/**
 * Frontend-only 4th state for the "Frais de dossier" screen — a dossier with no `prix` set yet.
 * Deliberately NOT part of the backend FinancialStatus enum: FinancialStatus::resolve() has
 * exactly 3 states and stays untouched (see Bloc 1 decision) — this is purely a display/filter
 * concern layered on top, derived from `prix === null` rather than ever being returned by the
 * server's own statutFinancier field.
 */
export const PRIX_NON_DEFINI = 'prix_non_defini' as const;

export type DisplayFinancialStatus = FinancialStatus | typeof PRIX_NON_DEFINI;

export function displayFinancialStatus(dossier: { prix: number | null; statutFinancier: FinancialStatus }): DisplayFinancialStatus {
  return dossier.prix === null ? PRIX_NON_DEFINI : dossier.statutFinancier;
}

export function displayFinancialStatusLabel(status: DisplayFinancialStatus): string {
  return status === PRIX_NON_DEFINI ? 'Prix à définir' : FINANCIAL_STATUS_LABELS[status];
}
