import { BaseFilter } from '../common/base-filter.model';

export enum DossierStatus {
  Brouillon = 'brouillon',
  EnCours = 'en_cours',
  EnAttenteClient = 'en_attente_client',
  EnAttenteAdmin = 'en_attente_admin',
  Finalise = 'finalise',
  Annule = 'annule',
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
}

export interface DossierFilter extends BaseFilter {
  status?: DossierStatus | 'active' | 'completed';
  clientId?: number;
  vehicleId?: number;
  assigneeId?: number;
}
