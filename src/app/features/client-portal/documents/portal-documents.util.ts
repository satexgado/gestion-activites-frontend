import { FichierUsage } from '../../../core/models/fichier/fichier.model';
import { expiryStatus } from '../../../core/utils/expiry-status.util';
import { DsBadgeVariant } from '../../../design-system/ui/ds-badge/ds-badge.component';

export type DocumentStatus = 'valide' | 'en_attente' | 'rejete';

/** What the client reads on a document row — facts only, nothing to act on. */
export const DOCUMENT_STATUS_VIEWS: Record<DocumentStatus, { label: string; variant: DsBadgeVariant }> = {
  valide: { label: 'Validée', variant: 'success' },
  en_attente: { label: 'En vérification', variant: 'info' },
  rejete: { label: 'Refusée', variant: 'danger' },
};

const SEVERITY: Record<DocumentStatus, number> = { valide: 1, en_attente: 2, rejete: 3 };

/** One file can serve several dossiers: the row shows the most worrying status among its usages (null when it serves nothing). */
export function worstStatus(usages: FichierUsage[]): DocumentStatus | null {
  const statuses = usages.map((u) => u.statut).filter((s): s is DocumentStatus => s === 'valide' || s === 'en_attente' || s === 'rejete');
  return statuses.length === 0 ? null : statuses.reduce((worst, s) => (SEVERITY[s] > SEVERITY[worst] ? s : worst));
}

/** The earliest expiry date (YYYY-MM-DD) among the usages — the one that needs attention first. */
export function earliestExpiry(usages: FichierUsage[]): string | null {
  const dates = usages.map((u) => u.dateExpiration).filter((d): d is string => !!d);
  return dates.length === 0 ? null : dates.reduce((min, d) => (d < min ? d : min));
}

/** "Expire le 12/11/2026" / "Expiré le …", tinted by the app-wide échéance tiers (red expired, orange within 60 days). */
export function expiryView(date: string): { label: string; variant: DsBadgeVariant } {
  const [year, month, day] = date.split('-');
  const status = expiryStatus(date);
  return { label: `${status.label === 'Expiré' ? 'Expiré' : 'Expire'} le ${day}/${month}/${year}`, variant: status.variant };
}
