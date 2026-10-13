import { matchesSearch, normalizeForSearch } from './normalize-for-search.util';

describe('normalizeForSearch', () => {
  it('drops accents and case', () => {
    expect(normalizeForSearch('  Éric DÉPÔT ')).toBe('eric depot');
  });
});

describe('matchesSearch', () => {
  const fields = ['Renault', 'Clio', 'AA-123-BB', 'Immatriculation neuve', null, undefined, 'Vérification des pièces'];

  it('matches everything on an empty query', () => {
    expect(matchesSearch(fields, '')).toBe(true);
    expect(matchesSearch(fields, '   ')).toBe(true);
  });

  it('requires every word, in any order', () => {
    expect(matchesSearch(fields, 'clio renault')).toBe(true);
    expect(matchesSearch(fields, 'renault clio introuvable')).toBe(false);
  });

  it('ignores case and accents', () => {
    expect(matchesSearch(fields, 'VERIFICATION pieces')).toBe(true);
  });

  it('finds a plate without its dashes, and the other way round', () => {
    expect(matchesSearch(fields, 'aa123bb')).toBe(true);
    expect(matchesSearch(['AA123BB'], 'aa-123-bb')).toBe(true);
  });

  it('does not glue the end of a field to the start of the next one', () => {
    expect(matchesSearch(['abc-', 'def'], 'cd')).toBe(false);
  });

  it('does not match on punctuation alone', () => {
    expect(matchesSearch(fields, '--')).toBe(false);
  });
});
