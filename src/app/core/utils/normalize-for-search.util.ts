/** Case/accent-insensitive normalization for client-side text filtering (e.g. "Depont" matching "Dupont"). */
export function normalizeForSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

const stripPunctuation = (value: string): string => value.replace(/[^a-z0-9]/g, '');

/**
 * Word-by-word search over the fields of one record: every word of the query must be found, in any
 * order, ignoring case and accents; a word also matches when it only differs by punctuation, so
 * "AA123BB" finds "AA-123-BB". An empty query matches everything. Mirrors the server's PortalSearch.
 */
export function matchesSearch(fields: (string | null | undefined)[], query: string): boolean {
  const words = normalizeForSearch(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return true;
  }

  const normalized = fields.filter((f): f is string => !!f).map(normalizeForSearch);
  const haystack = normalized.join(' ');
  // Per field, so the end of one field never glues to the start of the next.
  const compact = normalized.map(stripPunctuation).join(' ');

  return words.every((word) => {
    if (haystack.includes(word)) {
      return true;
    }
    const bare = stripPunctuation(word);
    return bare !== '' && compact.includes(bare);
  });
}
