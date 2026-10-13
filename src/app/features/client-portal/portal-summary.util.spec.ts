import { Dossier, DossierStatus } from '../../core/models/dossier/dossier.model';
import { isOngoing, kpiHints, overviewKpis, overviewSummary } from './portal-summary.util';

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

describe('overviewKpis', () => {
  it('adds up what is left to pay, ignoring cancelled and rejected dossiers', () => {
    const kpis = overviewKpis(
      [
        dossier({ resteDue: 100000, totalPaye: 50000 }),
        dossier({ clientState: 'termine', resteDue: 100000, totalPaye: 200000 }),
        dossier({ clientState: 'annule', statut: DossierStatus.Annule, resteDue: 999999, totalPaye: 0 }),
        dossier({ resteDue: 0, totalPaye: 300000 }),
      ],
      2
    );
    expect(kpis.resteAPayer).toBe(200000);
    expect(kpis.resteDossiers).toBe(2);
  });

  it('counts what was paid on every dossier, whatever its state', () => {
    const kpis = overviewKpis(
      [dossier({ totalPaye: 1000 }), dossier({ clientState: 'termine', totalPaye: 2000 }), dossier({ clientState: 'annule', totalPaye: 500 })],
      1
    );
    expect(kpis.dejaPaye).toBe(3500);
  });

  it('counts the démarches under way, and those waiting on the client among them only', () => {
    const kpis = overviewKpis(
      [
        dossier({}),
        dossier({ statut: DossierStatus.EnAttenteClient }),
        dossier({ clientState: 'termine', statut: DossierStatus.Finalise }),
        dossier({ clientState: 'annule', statut: DossierStatus.EnAttenteClient }),
      ],
      1
    );
    expect(kpis.enCours).toBe(2);
    expect(kpis.enAttenteClient).toBe(1);
    expect(kpis.terminees).toBe(1);
    expect(kpis.total).toBe(4);
  });

  it('is all zeros without a dossier and tolerates dossiers without a price', () => {
    expect(overviewKpis([], 0)).toEqual({ resteAPayer: 0, resteDossiers: 0, enCours: 0, enAttenteClient: 0, dejaPaye: 0, terminees: 0, total: 0, vehicules: 0 });
    expect(overviewKpis([dossier({ resteDue: undefined, totalPaye: undefined })], 1).resteAPayer).toBe(0);
  });
});

describe('kpiHints', () => {
  const base = { resteAPayer: 0, resteDossiers: 0, enCours: 0, enAttenteClient: 0, dejaPaye: 0, terminees: 0, total: 0, vehicules: 0 };

  it('uses singular and plural', () => {
    expect(kpiHints({ ...base, resteDossiers: 1, total: 1, vehicules: 1 })).toMatchObject({ reste: "sur 1 dossier, à régler à l'agence", terminees: 'sur 1 au total · 1 véhicule' });
    expect(kpiHints({ ...base, resteDossiers: 2, total: 7, vehicules: 3 })).toMatchObject({ reste: "sur 2 dossiers, à régler à l'agence", terminees: 'sur 7 au total · 3 véhicules' });
  });

  it('says so when nothing is left to pay or nothing waits on the client', () => {
    expect(kpiHints(base).reste).toBe('rien à régler');
    expect(kpiHints(base).enCours).toBe("prises en charge par l'agence");
    expect(kpiHints({ ...base, enAttenteClient: 1 }).enCours).toBe('dont 1 en attente de vous');
  });
});
