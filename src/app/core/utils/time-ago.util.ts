/** "à l'instant", "il y a 5 min", "il y a 3 h", "hier", "il y a 6 jours", then the date — French, for "mis à jour …" lines. */
export function timeAgo(iso: string | null | undefined, now: number = Date.now()): string {
  const time = iso ? new Date(iso).getTime() : NaN;
  if (Number.isNaN(time)) {
    return '';
  }

  const minutes = Math.floor(Math.max(0, now - time) / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days === 1) return 'hier';
  if (days < 30) return `il y a ${days} jours`;

  return `le ${new Date(time).toLocaleDateString('fr-FR')}`;
}
