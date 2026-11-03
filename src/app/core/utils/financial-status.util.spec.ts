import { DossierStatus, FinancialStatus } from '../models/dossier/dossier.model';
import { dossierFinancialBadge } from './financial-status.util';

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