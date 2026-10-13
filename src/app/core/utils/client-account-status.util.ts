import { DsBadgeVariant } from '../../design-system/ui/ds-badge/ds-badge.component';
import { Client } from '../models/client/client.model';

export interface ClientAccountStatus {
  label: string;
  variant: DsBadgeVariant;
}

/** A client's Actif/Inactif status is its portal account's status; no linked account at all is "Sans compte". `hasAccount`/`actif` are only present on list/detail responses (see ClientResource). */
export function clientAccountStatus(client: Pick<Client, 'hasAccount' | 'actif'>): ClientAccountStatus | null {
  if (client.hasAccount === undefined) {
    return null;
  }
  if (!client.hasAccount) {
    return { label: 'Sans compte', variant: 'neutral' };
  }
  return client.actif ? { label: 'Actif', variant: 'success' } : { label: 'Inactif', variant: 'warning' };
}
