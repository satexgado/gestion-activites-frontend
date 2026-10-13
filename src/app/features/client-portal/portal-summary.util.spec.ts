import { Dossier } from '../../core/models/dossier/dossier.model';
import { isOngoing, overviewSummary } from './portal-summary.util';

const dossier = (over: Partial<Dossier>): Dossier => ({ id: 1, statut: 'en_cours', clientState: 'en_cours', ...over }) as unknown as Dossier;

describe('overviewSummary', () => {
  it('says so when the client has no dossier at all', () => {
    expect(overviewSummary([])).toContain('aucune démarche');
  });

  it('says nothing is ongoing when every dossier is finished or cancelled', () => {
    expect(overviewSummary([dossier({ clientState: 'termine' }), dossier({ clientState: 'annule' })])).toContain('Aucune démarche en cours');
  });

  it('counts ongoing démarches, singular and plural', () => {
    expect(overviewSummary([dossier({})])).toBe('Vous avez 1 démarche en cours.');
    expect(overviewSummary([dossier({}), dossier({}), dossier({ clientState: 'termine' })])).toBe('Vous avez 2 démarches en cours.');
  });

  it('never mentions pieces to hand over — the space is read-only', () => {
    expect(overviewSummary([dossier({})])).not.toMatch(/remettre|fournir/);
  });
});

describe('isOngoing', () => {
  it('excludes finished and cancelled dossiers', () => {
    expect(isOngoing({ clientState: 'termine' })).toBe(false);
    expect(isOngoing({ clientState: 'annule' })).toBe(false);
    expect(isOngoing({ clientState: 'en_cours' })).toBe(true);
  });
});
