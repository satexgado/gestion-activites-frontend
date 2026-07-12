import { BaseFilter } from '../common/base-filter.model';

export enum DossierStatus {
  Brouillon = 'brouillon',
  EnCours = 'en_cours',
  EnAttenteClient = 'en_attente_client',
  EnAttenteAdmin = 'en_attente_admin',
  Finalise = 'finalise',
  Annule = 'annule',
  Rejete = 'rejete',
}

export enum DocumentStatus {
  Manquant = 'manquant',
  EnAttente = 'en_attente',
  Valide = 'valide',
  Rejete = 'rejete',
}

export interface DossierDocument {
  id: number;
  dossierId: number;
  documentTypeId: number;
  /** Present only when documents.documentType is eager-loaded server-side (portal endpoints). */
  documentTypeLabel?: string;
  fichierUrl?: string;
  statut: DocumentStatus;
  commentaire?: string;
  uploadedAt?: string;
}

export interface DossierEvent {
  id: number;
  type: string;
  libelle: string;
  auteur: string;
  createdAt: string;
}

export interface DossierVehicleSummary {
  id: number;
  marque: string;
  modele: string;
  immatriculation?: string;
}

export interface DossierProcessTemplateSummary {
  id: number;
  label: string;
  etapes: { code: string; label: string; ordre: number; delai_jours?: number }[];
}

export interface DossierClientSummary {
  id: number;
  displayName: string;
}

export interface Dossier {
  id: number;
  reference: string;
  clientId: number;
  vehicleId: number;
  processTemplateId: number;
  statut: DossierStatus;
  etapeCourante: string;
  assigneeId?: number;
  dateCreation: string;
  dateCloture?: string;
  documents: DossierDocument[];
  historique: DossierEvent[];
  /** Present only when eager-loaded server-side (portal endpoints, reporting module's priority-dossiers — the `client` role can't resolve these itself). */
  client?: DossierClientSummary;
  vehicle?: DossierVehicleSummary;
  processTemplate?: DossierProcessTemplateSummary;
}

export interface DossierFilter extends BaseFilter {
  status?: DossierStatus | 'active' | 'completed';
  /** snake_case to match query-param convention (see VehicleFilter.client_id) — DossierController reads $request->query('client_id') etc. */
  client_id?: number;
  vehicle_id?: number;
  assignee_id?: number;
}
