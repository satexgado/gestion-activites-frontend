import { PortalNewsKind } from './data/portal-summary.service';

export type NewsTone = 'danger' | 'success' | 'accent' | 'info' | 'warning';

const VIEWS: Record<PortalNewsKind, { icon: string; tone: NewsTone }> = {
  document_refuse: { icon: 'fas fa-times', tone: 'danger' },
  document_valide: { icon: 'fas fa-check', tone: 'success' },
  etape: { icon: 'fas fa-step-forward', tone: 'accent' },
  finalisation: { icon: 'fas fa-flag-checkered', tone: 'success' },
  annulation: { icon: 'fas fa-ban', tone: 'warning' },
  rejet: { icon: 'fas fa-times-circle', tone: 'warning' },
  creation: { icon: 'fas fa-folder-plus', tone: 'accent' },
  prix: { icon: 'fas fa-tag', tone: 'info' },
  paiement: { icon: 'fas fa-money-bill-wave', tone: 'info' },
};

/** Icon and colour of a news row, by what happened. */
export function newsView(kind: PortalNewsKind): { icon: string; tone: NewsTone } {
  return VIEWS[kind] ?? { icon: 'fas fa-bell', tone: 'accent' };
}

/** Whole calendar days between a date and now, in the browser's day (a change at 23 h is "yesterday" at 8 h). */
function calendarDaysAgo(iso: string, now: Date): number {
  const date = new Date(iso);
  const day = (d: Date): number => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((day(now) - day(date)) / 86_400_000);
}

const dayMonth = (date: Date): string => `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;

/** "aujourd'hui", "hier", "avant-hier", then "le 22/08" — when a change happened. */
export function relativeDay(iso: string, now: Date = new Date()): string {
  const days = calendarDaysAgo(iso, now);
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return 'hier';
  if (days === 2) return 'avant-hier';
  return `le ${dayMonth(new Date(iso))}`;
}

/** The block's title: "Depuis le 21/08", "Depuis hier", or the hour when the previous visit was earlier today. */
export function newsHeading(sinceIso: string, now: Date = new Date()): string {
  const days = calendarDaysAgo(sinceIso, now);
  if (days <= 0) {
    const since = new Date(sinceIso);
    return `Depuis ${since.getHours()} h ${String(since.getMinutes()).padStart(2, '0')}`;
  }
  if (days === 1) return 'Depuis hier';
  return `Depuis le ${dayMonth(new Date(sinceIso))}`;
}

/** "Mutation · CI-4821-AB · avant-hier" — which démarche, which vehicle, when. */
export function newsMeta(item: { demarche: string | null; plaque: string | null; at: string }, now: Date = new Date()): string {
  return [item.demarche, item.plaque, relativeDay(item.at, now)].filter((part) => !!part).join(' · ');
}

/** Rows shown before "Voir les N autres". */
export const NEWS_VISIBLE = 3;

/** "Voir les 2 autres" / "Voir l'autre" — null when everything already fits. */
export function moreLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "Voir l'autre nouveauté" : `Voir les ${count} autres`;
}
