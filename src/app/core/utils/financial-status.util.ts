import { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';
import { DossierStatus, FinancialStatus } from '../models/dossier/dossier.model';
import { formatFcfa } from './currency.util';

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

/** What a list row shows for the financial status: the badge text, its colour and a tooltip with the reste à payer. */
export interface FinancialBadge {
  label: string;
  variant: DsBadgeVariant;
  title: string;
}

/**
 * Financial badge of a dossier list row, or `null` when there is nothing honest to show:
 * - a cancelled/rejected dossier is not billed (same rule as the "reste à payer" elsewhere), so "Impayé" would mislead;
 * - an offline snapshot never stores money (see dossier-offline-redact.util.ts), so the fields are simply absent —
 *   showing a guessed status there would be worse than showing none.
 * Takes optional money fields on purpose so redacted rows type-check.
 */
export function dossierFinancialBadge(dossier: {
  statut: DossierStatus | string;
  prix?: number | null;
  statutFinancier?: FinancialStatus;
  resteDue?: number;
}): FinancialBadge | null {
  if (dossier.statut === DossierStatus.Annule || dossier.statut === DossierStatus.Rejete) {
    return null;
  }
  if (dossier.prix === undefined || dossier.statutFinancier === undefined) {
    return null;
  }

  const status = displayFinancialStatus({ prix: dossier.prix, statutFinancier: dossier.statutFinancier });
  const reste = dossier.resteDue ?? 0;
  const title =
    status === PRIX_NON_DEFINI ? 'Aucun prix défini pour ce dossier' : reste > 0 ? `Reste à payer : ${formatFcfa(reste)}` : 'Aucun reste à payer';

  return { label: displayFinancialStatusLabel(status), variant: financialStatusVariant(status), title };
}

/** Figures of the "Facturation" section of the list's quick-preview drawer. */
export interface FinancialSummary {
  badge: FinancialBadge;
  prix: number | null;
  paye: number;
  /** `null` while the price is not defined: nothing can be owed yet. */
  reste: number | null;
  /** `undefined` when the API did not send them (internal figures, accounts with dossiers:read only). */
  frais: number | undefined;
  /** `undefined` when not sent, `null` while the price is not defined (no margin to compute). */
  marge: number | null | undefined;
}

/**
 * What the quick-preview drawer shows about money, or `null` (no section at all) under the same rules as
 * `dossierFinancialBadge`: cancelled/rejected dossiers are not billed, and an offline snapshot carries no money.
 * `frais` / `marge` are shown only if the server sent them — the server is what decides who may see them.
 */
export function dossierFinancialSummary(dossier: {
  statut: DossierStatus | string;
  prix?: number | null;
  totalPaye?: number;
  resteDue?: number;
  statutFinancier?: FinancialStatus;
  totalFrais?: number;
  marge?: number | null;
}): FinancialSummary | null {
  const badge = dossierFinancialBadge(dossier);
  if (badge === null || dossier.prix === undefined) {
    return null;
  }

  const priced = dossier.prix !== null;
  return {
    badge,
    prix: dossier.prix,
    paye: dossier.totalPaye ?? 0,
    reste: priced ? (dossier.resteDue ?? 0) : null,
    frais: dossier.totalFrais,
    marge: priced ? dossier.marge : dossier.marge === undefined ? undefined : null,
  };
}
