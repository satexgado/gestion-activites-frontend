import { adjacentPendingKey, nextPendingKey, queueProgress } from './action-queue-state.util';

const none = new Set<string>();

describe('nextPendingKey', () => {
  const keys = ['a', 'b', 'c', 'd'];

  it('starts with the first item when nothing is current', () => {
    expect(nextPendingKey(keys, null, none, none)).toBe('a');
  });

  it('moves to the next item after the current one', () => {
    expect(nextPendingKey(keys, 'a', new Set(['a']), none)).toBe('b');
  });

  it('ignores treated items', () => {
    expect(nextPendingKey(keys, 'a', new Set(['a', 'b']), none)).toBe('c');
  });

  it('wraps around to unhandled items before the current one', () => {
    expect(nextPendingKey(keys, 'd', new Set(['d']), none)).toBe('a');
  });

  it('offers skipped items only after every other item is handled', () => {
    // a skipped, b current and just treated → c and d come before the skipped a
    expect(nextPendingKey(keys, 'b', new Set(['b']), new Set(['a']))).toBe('c');
    // c, d treated too → only the skipped a is left
    expect(nextPendingKey(keys, 'd', new Set(['b', 'c', 'd']), new Set(['a']))).toBe('a');
  });

  it('cycles through skipped items instead of staying on the current one', () => {
    expect(nextPendingKey(['a', 'b'], 'a', none, new Set(['a', 'b']))).toBe('b');
    expect(nextPendingKey(['a', 'b'], 'b', none, new Set(['a', 'b']))).toBe('a');
  });

  it('returns null when everything is treated', () => {
    expect(nextPendingKey(keys, 'd', new Set(keys), none)).toBeNull();
    expect(nextPendingKey([], null, none, none)).toBeNull();
  });
});

describe('adjacentPendingKey', () => {
  const keys = ['a', 'b', 'c', 'd'];

  it('moves to the next and previous items', () => {
    expect(adjacentPendingKey(keys, 'b', none, 'next')).toBe('c');
    expect(adjacentPendingKey(keys, 'b', none, 'previous')).toBe('a');
  });

  it('skips treated items in both directions', () => {
    expect(adjacentPendingKey(keys, 'a', new Set(['b']), 'next')).toBe('c');
    expect(adjacentPendingKey(keys, 'd', new Set(['c']), 'previous')).toBe('b');
  });

  it('stays on the current item at the ends and never wraps', () => {
    expect(adjacentPendingKey(keys, 'd', none, 'next')).toBe('d');
    expect(adjacentPendingKey(keys, 'a', none, 'previous')).toBe('a');
    expect(adjacentPendingKey(keys, 'c', new Set(['d']), 'next')).toBe('c');
  });

  it('does not mark anything: skipped items remain reachable', () => {
    expect(adjacentPendingKey(keys, 'a', none, 'next')).toBe('b');
  });

  it('starts at the first item when nothing is current', () => {
    expect(adjacentPendingKey(keys, null, none, 'next')).toBe('a');
    expect(adjacentPendingKey([], null, none, 'next')).toBeNull();
  });
});

describe('queueProgress', () => {
  it('counts only treated keys that are still in the queue', () => {
    expect(queueProgress(['a', 'b', 'c'], new Set(['a', 'x']))).toEqual({ total: 3, done: 1, ratio: 1 / 3 });
  });

  it('is zero for an empty queue', () => {
    expect(queueProgress([], none)).toEqual({ total: 0, done: 0, ratio: 0 });
  });
});
