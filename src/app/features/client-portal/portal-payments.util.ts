import { GroupSortField, PaymentGroupBy, PaymentQuery, PortalOperation } from './data/portal-payment.service';

export interface GroupView {
  value: PaymentGroupBy;
  label: string;
  /** Column heading of the grouped table. */
  heading: string;
  icon: string;
}

/** The three ways to read the statement. */
export const GROUP_VIEWS: GroupView[] = [
  { value: 'vehicule', label: 'Véhicule', heading: 'Véhicule', icon: 'fas fa-car' },
  { value: 'titulaire', label: 'Titulaire', heading: 'Titulaire', icon: 'fas fa-id-card' },
  { value: 'dossier', label: 'Dossier', heading: 'Dossier', icon: 'fas fa-folder-open' },
];

/** The choices of the "Trier par…" menu for the grouped table — the first one is the grouping's own name. */
export function groupSortFields(by: PaymentGroupBy): { value: GroupSortField; label: string }[] {
  const name = GROUP_VIEWS.find((v) => v.value === by)?.label ?? 'Nom';
  return [
    { value: 'nom', label: name },
    { value: 'facture', label: 'Facturé' },
    { value: 'paye', label: 'Payé' },
    { value: 'reste', label: 'Reste à payer' },
    { value: 'activite', label: 'Dernière opération' },
  ];
}

/** The twelve months, in the order of the "Mois" filter (index 0 = janvier = month 1). */
export const MONTH_NAMES = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** How many of the panel's filters are set — the badge on "Filtres". */
export function activeFilterCount(query: PaymentQuery): number {
  const set = [
    query.type,
    query.vehicleId,
    query.processTemplateId,
    query.year,
    query.month,
    query.from,
    query.to,
    query.min,
    query.max,
  ].filter((value) => value !== null && value !== undefined && value !== '').length;
  return set + (query.withBalance ? 1 : 0);
}

/** True when anything narrows the statement: a search or at least one filter. */
export function hasSelection(query: PaymentQuery): boolean {
  return !!query.search?.trim() || activeFilterCount(query) > 0;
}

/** "Versement" or "Frais · Mutation". */
export function operationTitle(op: Pick<PortalOperation, 'kind' | 'demarche'>): string {
  if (op.kind === 'versement') return 'Versement';
  return op.demarche ? `Frais · ${op.demarche}` : 'Frais';
}

/** "22/08/26" (table) or "22/08" (phone) from a Y-m-d date. */
export function shortDate(date: string, withYear: boolean): string {
  const [year, month, day] = date.split('-');
  return withYear ? `${day}/${month}/${year.slice(2)}` : `${day}/${month}`;
}
