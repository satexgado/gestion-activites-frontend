import { timeAgo } from './time-ago.util';

const NOW = new Date('2026-10-10T12:00:00Z').getTime();
const ago = (ms: number) => new Date(NOW - ms).toISOString();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

describe('timeAgo', () => {
  it('says "à l\'instant" under a minute', () => {
    expect(timeAgo(ago(20_000), NOW)).toBe("à l'instant");
  });

  it('counts minutes then hours', () => {
    expect(timeAgo(ago(5 * MIN), NOW)).toBe('il y a 5 min');
    expect(timeAgo(ago(3 * HOUR), NOW)).toBe('il y a 3 h');
  });

  it('says "hier" for one day and counts days after that', () => {
    expect(timeAgo(ago(DAY + HOUR), NOW)).toBe('hier');
    expect(timeAgo(ago(6 * DAY), NOW)).toBe('il y a 6 jours');
  });

  it('falls back to the date after a month', () => {
    expect(timeAgo(ago(45 * DAY), NOW)).toMatch(/^le \d{2}\/\d{2}\/\d{4}$/);
  });

  it('is empty for a missing or invalid date', () => {
    expect(timeAgo(null, NOW)).toBe('');
    expect(timeAgo('pas une date', NOW)).toBe('');
  });
});
