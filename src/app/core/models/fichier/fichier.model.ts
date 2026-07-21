import { BaseFilter } from '../common/base-filter.model';

/**
 * Where a file is used — either a piece on a dossier (dossierDocumentId/dossierId/
 * dossierReference/statut present) or attached directly to a vehicle from the
 * Portail client (vehicleId/vehicleLabel present, no dossier at all — see
 * VehicleDocument server-side).
 */
export interface FichierUsage {
  dossierDocumentId?: number;
  dossierId?: number;
  dossierReference?: string;
  documentTypeId?: number;
  documentTypeLabel?: string;
  statut?: string;
  vehicleId?: number;
  vehicleLabel?: string;
}

/** A client-scoped library entry — one physical file, possibly attached to several dossiers (see Fichier::dossierDocuments server-side). */
export interface Fichier {
  id: number;
  clientId: number;
  /** Present when the client relation is eager-loaded (staff library list/detail — absent on the portal, which is already scoped to one client). */
  clientNom?: string;
  nomOriginal: string;
  mimeType: string;
  taille: number;
  createdAt: string;
  usagesCount: number;
  /** Present only on the detail view (FichierController::show) — the list only needs the count badge. */
  usages?: FichierUsage[];
}

export interface FichierFilter extends BaseFilter {
  client_id?: number;
  mime_family?: 'image' | 'pdf' | 'autre';
  document_type_id?: number;
  vehicle_id?: number;
}
