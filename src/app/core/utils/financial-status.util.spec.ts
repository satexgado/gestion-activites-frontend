import { DossierStatus, FinancialStatus } from '../models/dossier/dossier.model';
import { dossierFinancialBadge, dossierFinancialSummary } from './financial-status.util';

const row = (over: Record<string, unknown> = {}) => ({
  statut: DossierStatus.EnCours,
  prix: 50000,
  statutFinancier: FinancialStatus.Impaye,
  resteDue: 50000,
  ...over,
});

describe('dossierFinancialBadge', () => {
  it('maps each financial status to its label and colour', () => {
    expect(dossierFinancialBadge(row())).toMatchObject({ label: 'Impayé', variant: 'danger' });
    expect(dossierFinancialBadge(row({ statutFinancier: FinancialStatus.PartiellementPaye, resteDue: 20000 }))).toMatchObject({
      label: 'Partiellement payé',
      variant: 'warning',
    });
    expect(dossierFinancialBadge(row({ statutFinancier: FinancialStatus.Paye, resteDue: 0 }))).toMatchObject({ label: 'Payé', variant: 'success' });
  });

  it('shows "Prix à définir" when the dossier has no price yet', () => {
    expect(dossierFinancialBadge(row({ prix: null, resteDue: 0 }))).toMatchObject({ label: 'Prix à définir', variant: 'neutral' });
  });

  it('puts the reste à payer in the tooltip', () => {
    expect(dossierFinancialBadge(row({ resteDue: 20000 }))?.title).toContain('Reste à payer');
    expect(dossierFinancialBadge(row({ resteDue: 20000 }))?.title).toMatch(/20\D?000/);
    expect(dossierFinancialBadge(row({ statutFinancier: FinancialStatus.Paye, resteDue: 0 }))?.title).toBe('Aucun reste à payer');
  });

  it('shows nothing for a cancelled or rejected dossier (not billed)', () => {
    expect(dossierFinancialBadge(row({ statut: DossierStatus.Annule }))).toBeNull();
    expect(dossierFinancialBadge(row({ statut: DossierStatus.Rejete }))).toBeNull();
  });

  it('shows nothing for a redacted offline row (money fields absent)', () => {
    expect(dossierFinancialBadge({ statut: DossierStatus.EnCours })).toBeNull();
  });

  it('still shows the badge of a finalised dossier', () => {
    expect(dossierFinancialBadge(row({ statut: DossierStatus.Finalise }))).not.toBeNull();
  });
});

describe('dossierFinancialSummary', () => {
  const money = (over: Record<string, unknown> = {}) => ({
    statut: DossierStatus.EnCours,
    prix: 45000,
    totalPaye: 34500,
    resteDue: 10500,
    statutFinancier: FinancialStatus.PartiellementPaye,
    totalFrais: 12000,
    marge: 33000,
    ...over,
  });

  it('gathers the badge and every figure of a priced dossier', () => {
    const summary = dossierFinancialSummary(money());
    expect(summary).toMatchObject({ prix: 45000, paye: 34500, reste: 10500, frais: 12000, marge: 33000 });
    expect(summary?.badge.label).toBe('Partiellement payé');
  });

  it('keeps a negative margin as is (real information, not clamped)', () => {
    expect(dossierFinancialSummary(money({ marge: -4000 }))?.marge).toBe(-4000);
  });

  it('has no reste dû and no margin while the price is not defined', () => {
    const summary = dossierFinancialSummary(money({ prix: null, resteDue: 0, marge: null, totalPaye: 0 }));
    expect(summary).toMatchObject({ prix: null, reste: null, marge: null, paye: 0 });
    expect(summary?.badge.label).toBe('Prix à définir');
  });

  it('leaves frais and marge undefined when the API did not send them', () => {
    const { totalFrais, marge, ...withoutInternal } = money();
    const summary = dossierFinancialSummary(withoutInternal);
    expect(summary?.frais).toBeUndefined();
    expect(summary?.marge).toBeUndefined();
    expect(summary?.reste).toBe(10500);
  });

  it('has no section for a cancelled or rejected dossier', () => {
    expect(dossierFinancialSummary(money({ statut: DossierStatus.Annule }))).toBeNull();
    expect(dossierFinancialSummary(money({ statut: DossierStatus.Rejete }))).toBeNull();
  });

  it('has no section for a redacted offline row', () => {
    expect(dossierFinancialSummary({ statut: DossierStatus.EnCours })).toBeNull();
  });
});