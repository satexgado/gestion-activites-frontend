import { kpiHints, overviewSummary } from './portal-summary.util';

describe('overviewSummary', () => {
  it('says so when the client has no dossier at all', () => {
    expect(overviewSummary(0, 0)).toContain('aucune démarche');
  });

  it('says nothing is ongoing when every dossier is finished or cancelled', () => {
    expect(overviewSummary(0, 5)).toContain('Aucune démarche en cours');
  });

  it('counts ongoing démarches, singular and plural', () => {
    expect(overviewSummary(1, 4)).toBe('Vous avez 1 démarche en cours.');
    expect(overviewSummary(2, 4)).toBe('Vous avez 2 démarches en cours.');
  });

  it('never mentions pieces to hand over — the space is read-only', () => {
    expect(overviewSummary(3, 3)).not.toMatch(/remettre|fournir/);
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
