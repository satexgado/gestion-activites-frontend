import { moreLabel, newsHeading, newsMeta, newsView, relativeDay } from './portal-news.util';

describe('portal news', () => {
  // Wednesday 21 August 2026, 18:40 local time.
  const now = new Date(2026, 7, 21, 18, 40);
  const at = (day: number, hour = 9, minute = 0): string => new Date(2026, 7, day, hour, minute).toISOString();

  describe('relativeDay', () => {
    it('says today, yesterday and the day before yesterday in words', () => {
      expect(relativeDay(at(21, 8), now)).toBe("aujourd'hui");
      expect(relativeDay(at(20, 23), now)).toBe('hier');
      expect(relativeDay(at(19, 7), now)).toBe('avant-hier');
    });

    it('gives the date beyond that', () => {
      expect(relativeDay(at(12), now)).toBe('le 12/08');
    });

    it('counts calendar days, not 24 hour blocks', () => {
      expect(relativeDay(new Date(2026, 7, 20, 23, 59).toISOString(), new Date(2026, 7, 21, 0, 5))).toBe('hier');
    });
  });

  describe('newsHeading', () => {
    it('uses the date, "hier" or the hour of the previous visit', () => {
      expect(newsHeading(at(18), now)).toBe('Depuis le 18/08');
      expect(newsHeading(at(20, 15), now)).toBe('Depuis hier');
      expect(newsHeading(at(21, 7, 5), now)).toBe('Depuis 7 h 05');
    });
  });

  describe('newsMeta', () => {
    it('joins démarche, plate and day, skipping what is missing', () => {
      expect(newsMeta({ demarche: 'Mutation', plaque: 'CI-4821-AB', at: at(19) }, now)).toBe('Mutation · CI-4821-AB · avant-hier');
      expect(newsMeta({ demarche: null, plaque: null, at: at(21, 8) }, now)).toBe("aujourd'hui");
    });
  });

  it('colours a refusal as an alert and a payment as information', () => {
    expect(newsView('document_refuse').tone).toBe('danger');
    expect(newsView('paiement').tone).toBe('info');
  });

  describe('moreLabel', () => {
    it('words the expander, singular and plural, and disappears when everything fits', () => {
      expect(moreLabel(0)).toBeNull();
      expect(moreLabel(1)).toBe("Voir l'autre nouveauté");
      expect(moreLabel(2)).toBe('Voir les 2 autres');
    });
  });
});
