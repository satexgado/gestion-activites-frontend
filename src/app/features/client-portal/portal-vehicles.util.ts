import { Vehicle } from '../../core/models/vehicle/vehicle.model';

/** What a vehicle is called in a filter: its plate, or "marque modèle" when it has none. */
export function vehicleFilterLabel(vehicle: Pick<Vehicle, 'immatriculation' | 'marque' | 'modele'>): string {
  return vehicle.immatriculation || `${vehicle.marque} ${vehicle.modele}`.trim();
}

/**
 * Vehicles in alphabetical order of the label shown in the filter (accents and case ignored, "AB-2" before
 * "AB-10") — the server sorts by marque, which reads as random when the label is the plate.
 */
export function sortedByFilterLabel(vehicles: Vehicle[]): Vehicle[] {
  return [...vehicles].sort((a, b) =>
    vehicleFilterLabel(a).localeCompare(vehicleFilterLabel(b), 'fr', { sensitivity: 'base', numeric: true })
  );
}
