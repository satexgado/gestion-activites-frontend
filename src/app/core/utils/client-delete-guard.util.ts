import { Client } from '../models/client/client.model';

/** Mirrors ClientController::destroy()'s 4-condition guard (vehicles, portal account, tarif
 * spécifique, fichiers) — names the first blocking condition, same one-message-at-a-time
 * convention as role-list's userCount tooltip. Shared by client-list and client-detail. */
export function clientDeleteBlockedReason(client: Client): string | null {
  if (client.vehiclesCount) {
    return `${client.vehiclesCount} véhicule${client.vehiclesCount > 1 ? 's' : ''} rattaché${client.vehiclesCount > 1 ? 's' : ''} — ne peut pas être supprimé`;
  }
  if (client.hasAccount) {
    return 'Un compte portail est lié à ce client — ne peut pas être supprimé';
  }
  if (client.tarifsSpecifiquesCount) {
    return 'Un tarif spécifique est rattaché à ce client — ne peut pas être supprimé';
  }
  if (client.fichiersCount) {
    return 'Des fichiers sont rattachés à ce client — ne peut pas être supprimé';
  }
  return null;
}
