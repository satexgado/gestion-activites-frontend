import { FichierUsage } from '../../../core/models/fichier/fichier.model';
import { earliestExpiry, expiryView, worstStatus } from './portal-documents.util';

const usage = (over: Partial<FichierUsage>): FichierUsage => ({ ...over }) as FichierUsage;
const inDays = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

describe('worstStatus', () => {
  it('is null when the file serves nothing', () => {
    expect(worstStatus([])).toBeNull();
    expect(worstStatus([usage({})])).toBeNull();
  });

  it('keeps the most worrying status', () => {
    expect(worstStatus([usage({ statut: 'valide' }), usage({ statut: 'en_attente' })])).toBe('en_attente');
    expect(worstStatus([usage({ statut: 'valide' }), usage({ statut: 'rejete' }), usage({ statut: 'en_attente' })])).toBe('rejete');
    expect(worstStatus([usage({ statut: 'valide' })])).toBe('valide');
  });

  it('ignores a piece that was never received', () => {
    expect(worstStatus([usage({ statut: 'manquant' })])).toBeNull();
  });
});

describe('earliestExpiry', () => {
  it('picks the earliest date, ignoring usages without one', () => {
    expect(earliestExpiry([usage({ dateExpiration: '2027-05-01' }), usage({}), usage({ dateExpiration: '2026-11-12' })])).toBe('2026-11-12');
    expect(earliestExpiry([usage({ dateExpiration: null })])).toBeNull();
  });
});

describe('expiryView', () => {
  it('reads "Expiré" in red once past', () => {
    const view = expiryView('2020-01-31');
    expect(view.label).toBe('Expiré le 31/01/2020');
    expect(view.variant).toBe('danger');
  });

  it('warns within 60 days and is calm beyond', () => {
    expect(expiryView(inDays(10)).variant).toBe('warning');
    expect(expiryView(inDays(10)).label.startsWith('Expire le ')).toBe(true);
    expect(expiryView(inDays(400)).variant).toBe('success');
  });
});
