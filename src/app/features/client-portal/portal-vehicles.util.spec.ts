import { Vehicle } from '../../core/models/vehicle/vehicle.model';
import { sortedByFilterLabel, vehicleFilterLabel } from './portal-vehicles.util';

const v = (over: Partial<Vehicle>): Vehicle => ({ id: 1, marque: 'Renault', modele: 'Clio', ...over }) as Vehicle;

describe('vehicleFilterLabel', () => {
  it('is the plate, or "marque modèle" without one', () => {
    expect(vehicleFilterLabel(v({ immatriculation: 'AA-123-BB' }))).toBe('AA-123-BB');
    expect(vehicleFilterLabel(v({ marque: 'Tesla', modele: 'Model 3' }))).toBe('Tesla Model 3');
  });
});

describe('sortedByFilterLabel', () => {
  it('sorts alphabetically by the displayed label, accents and case ignored, numbers naturally', () => {
    const sorted = sortedByFilterLabel([
      v({ id: 1, immatriculation: 'BA-110-AK' }),
      v({ id: 2, immatriculation: 'ba-102-ab' }),
      v({ id: 3, immatriculation: undefined, marque: 'Écureuil', modele: 'X' }),
      v({ id: 4, immatriculation: 'AA-123-BB' }),
      v({ id: 5, immatriculation: 'BA-2-ZZ' }),
    ]);
    expect(sorted.map((x) => x.id)).toEqual([4, 5, 2, 1, 3]);
  });

  it('does not mutate the input', () => {
    const input = [v({ id: 1, immatriculation: 'B' }), v({ id: 2, immatriculation: 'A' })];
    sortedByFilterLabel(input);
    expect(input.map((x) => x.id)).toEqual([1, 2]);
  });
});
