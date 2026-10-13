/**
 * Which item to work next in a queue. Items already done ("treated") are never offered again;
 * items the user chose to skip are offered only once everything else has been handled, so
 * "Passer" really means "later". Returns null when nothing is left to do.
 */
export function nextPendingKey(
  keys: readonly string[],
  currentKey: string | null,
  treated: ReadonlySet<string>,
  skipped: ReadonlySet<string>
): string | null {
  const pending = keys.filter((key) => !treated.has(key));
  if (pending.length === 0) {
    return null;
  }

  const currentIndex = currentKey === null ? -1 : keys.indexOf(currentKey);
  const fresh = (key: string) => !treated.has(key) && !skipped.has(key);

  const after = keys.slice(currentIndex + 1).find(fresh);
  if (after !== undefined) {
    return after;
  }
  const before = keys.slice(0, currentIndex + 1).find(fresh);
  if (before !== undefined) {
    return before;
  }

  // Everything left was skipped: come back to the skipped ones, in order, starting after the current one.
  return pending.find((key) => keys.indexOf(key) > currentIndex && key !== currentKey) ?? pending.find((key) => key !== currentKey) ?? pending[0];
}

/**
 * Arrow-key navigation: the neighbouring item that still needs work, in list order — treated items
 * are skipped (an action must never be run twice on a finished item), skipped ones stay reachable.
 * Stops at the ends instead of wrapping; returns the current key when there is nowhere to go.
 */
export function adjacentPendingKey(
  keys: readonly string[],
  currentKey: string | null,
  treated: ReadonlySet<string>,
  direction: 'previous' | 'next'
): string | null {
  const index = currentKey === null ? -1 : keys.indexOf(currentKey);
  const candidates = direction === 'next' ? keys.slice(index + 1) : keys.slice(0, Math.max(index, 0)).reverse();
  return candidates.find((key) => !treated.has(key)) ?? currentKey;
}

/** "12 / 40 traités" counters — `treated` may contain keys of a previous load, only live keys count. */
export function queueProgress(keys: readonly string[], treated: ReadonlySet<string>): { total: number; done: number; ratio: number } {
  const done = keys.filter((key) => treated.has(key)).length;
  return { total: keys.length, done, ratio: keys.length === 0 ? 0 : done / keys.length };
}
