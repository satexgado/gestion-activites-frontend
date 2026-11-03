import { Dossier, DossierStatus, FinancialStatus } from '../models/dossier/dossier.model';
import { isOfflineDossierDetail, redactDossierFinancials } from './dossier-offline-redact.util';

const MONEY_KEYS = ['prix', 'totalPaye', 'resteDue', 'statutFinancier', 'montantBase', 'tarifSpecifique', 'paiements', 'totalFrais', 'marge', 'depenses'];

const dossier = (): Dossier =>
  ({
    id: 7,
    reference: 'DOS-00007',
    clientId: 1,
    vehicleId: 2,
    processTemplateId: 3,
    statut: DossierStatus.EnCours,
    etapeCourante: 'depot',
    dateCreation: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-02T10:00:00Z',
    documents: [],
    historique: [],
    prix: 45000,
    totalPaye: 30000,
    resteDue: 15000,
    statutFinancier: FinancialStatus.PartiellementPaye,
    montantBase: 40000,
    tarifSpecifique: null,
    paiements: [],
    totalFrais: 12000,
    marge: 33000,
    depenses: [],
    paiementsCount: 2,
    depensesCount: 1,
  }) as Dossier;

describe('redactDossierFinancials', () => {
  it('removes every money-related key — including the internal expenses and margin', () => {
    const redacted = redactDossierFinancials(dossier()) as Record<string, unknown>;

    expect(MONEY_KEYS.filter((key) => key in redacted)).toEqual([]);
  });

  it('keeps everything else, counts included (they only mirror the delete guard)', () => {
    const redacted = redactDossierFinancials(dossier());

    expect(redacted).toMatchObject({ id: 7, reference: 'DOS-00007', statut: DossierStatus.EnCours, paiementsCount: 2, depensesCount: 1 });
  });

  it('is recognised as an offline snapshot, a live dossier is not', () => {
    expect(isOfflineDossierDetail(redactDossierFinancials(dossier()))).toBe(true);
    expect(isOfflineDossierDetail(dossier())).toBe(false);
  });
});
