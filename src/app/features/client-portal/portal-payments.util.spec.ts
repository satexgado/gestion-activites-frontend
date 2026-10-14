import { PortalOperation } from './data/portal-payment.service';
import { GROUP_VIEWS, MONTH_NAMES, activeFilterCount, groupSortFields, hasSelection, operationTitle, shortDate } from './portal-payments.util';

const op = (kind: PortalOperation['kind']): Pick<PortalOperation, 'kind' | 'demarche'> => ({ kind, demarche: 'Mutation' });

describe('portal payments', () => {
  describe('views and sorts', () => {
    it('reads the statement by vehicle, titulaire or dossier', () => {
      expect(GROUP_VIEWS.map((v) => v.value)).toEqual(['vehicule', 'titulaire', 'dossier']);
      expect(GROUP_VIEWS.map((v) => v.heading)).toEqual(['Véhicule', 'Titulaire', 'Dossier']);
    });

    it('offers the sort fields of the grouped table, the first one named after the grouping', () => {
      expect(groupSortFields('vehicule').map((f) => f.value)).toEqual(['nom', 'facture', 'paye', 'reste', 'activite']);
      expect(groupSortFields('vehicule')[0].label).toBe('Véhicule');
      expect(groupSortFields('titulaire')[0].label).toBe('Titulaire');
      expect(groupSortFields('dossier')[0].label).toBe('Dossier');
    });

    it('lists the twelve months from janvier', () => {
      expect(MONTH_NAMES).toHaveLength(12);
      expect(MONTH_NAMES[0]).toBe('janvier');
      expect(MONTH_NAMES[7]).toBe('août');
    });
  });

  describe('selection', () => {
    it('counts every filter that is set, the balance box included', () => {
      expect(activeFilterCount({})).toBe(0);
      expect(activeFilterCount({ search: 'clio', orderBy: 'reste' })).toBe(0);
      expect(activeFilterCount({ type: 'frais', year: 2026, month: 3 })).toBe(3);
      expect(activeFilterCount({ from: '2026-01-01', to: '2026-02-01', min: 0, max: 5000, withBalance: true })).toBe(5);
      expect(activeFilterCount({ type: null, vehicleId: null, from: '', min: undefined })).toBe(0);
    });

    it('treats a typed search as a selection too', () => {
      expect(hasSelection({})).toBe(false);
      expect(hasSelection({ search: '   ' })).toBe(false);
      expect(hasSelection({ search: '7734' })).toBe(true);
      expect(hasSelection({ withBalance: true })).toBe(true);
    });
  });

  it('titles payments and fees', () => {
    expect(operationTitle(op('versement'))).toBe('Versement');
    expect(operationTitle(op('frais'))).toBe('Frais · Mutation');
    expect(operationTitle({ kind: 'frais', demarche: null })).toBe('Frais');
  });

  it('shortens a date, with or without the year', () => {
    expect(shortDate('2026-08-22', true)).toBe('22/08/26');
    expect(shortDate('2026-08-22', false)).toBe('22/08');
  });
});
