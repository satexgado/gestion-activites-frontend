import { BaseFilter } from '../common/base-filter.model';
import { Paiement } from '../paiement/paiement.model';
import { Depense } from '../depense/depense.model';

export enum FinancialStatus {
  Paye = 'paye',
  PartiellementPaye = 'partiellement_paye',
  Impaye = 'impaye',
}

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
  /** Library file backing this slot — null once fichier_id is set is never sent; absent/null means no file yet or a legacy row not yet backfilled. */
  fichierId?: number | null;
  fichierUrl?: string;
  /** Reference of the oldest OTHER dossier already using the same fichier — null on first use (see DocumentPayload::reutiliseDepuis server-side). */
  reutiliseDepuis?: string | null;
  statut: DocumentStatus;
  commentaire?: string;
  uploadedAt?: string;
  /** Validity end date of the underlying document, set by staff at validation — null until then. */
  dateExpiration?: string | null;
  /** Frozen at dossier creation from the template's requirement (see CreateDossierAction) —
   * never re-derived from the live ProcessTemplateDocumentRequirement afterward. */
  obligatoire: boolean;
  etapeCode?: string | null;
}

/** How a dossier reads from the client's side — see ClientDossierState server-side. Portal responses only. */
export type ClientDossierState = 'en_cours' | 'termine' | 'annule';

export interface DossierEvent {
  id: number;
  type: string;
  libelle: string;
  /** Staff-side only: portal responses never say which staff member acted. */
  auteur?: string;
  /** Null for client-portal-triggered events, or events created before this field existed. */
  auteurId?: number | null;
  createdAt: string;
}

export interface DossierVehicleSummary {
  id: number;
  marque: string;
  modele: string;
  immatriculation?: string;
  /** Only present for a genuine third-party titulaire — never the vehicle's own managing client. */
  titulaire?: { id: number; displayName: string };
}

export interface DossierProcessTemplateSummary {
  id: number;
  /** e.g. 'chgt_titulaire' — used by dossier-priority-action.util.ts to detect when a missing
   * third-party titulaire blocks progress (see ProcessTemplate.code backend-side). */
  code: string;
  label: string;
  /** Frozen at the dossier's own creation time (etapes_snapshot) — never the template's
   * current, possibly-edited shape. See DossierResource::toArray()'s processTemplate block. */
  etapes: { code: string; label: string; ordre: number; delaiJours?: number }[];
}

export interface DossierClientSummary {
  id: number;
  displayName: string;
  /** Staff-only (see DossierResource's $isStaff gate) — absent from portal responses. */
  telephone?: string;
}

export interface DossierTarifSpecifiqueSummary {
  id: number;
  montant: number;
  dateEffet: string;
}

export interface DossierAssigneeSummary {
  id: number;
  name: string;
}

export interface Dossier {
  id: number;
  reference: string;
  clientId: number;
  vehicleId: number;
  processTemplateId: number;
  statut: DossierStatus;
  /** Portal responses only (PortalDossierController) — the bucket behind the "Mes dossiers" chips. */
  clientState?: ClientDossierState;
  etapeCourante: string;
  assigneeId?: number;
  dateCreation: string;
  /** Concurrent-edit detection (dossier-detail polling + optimistic-lock writes) — see DossierResource. */
  updatedAt: string;
  dateCloture?: string;
  documents: DossierDocument[];
  historique: DossierEvent[];
  /** Present only when eager-loaded server-side (portal endpoints, reporting module's priority-dossiers — the `client` role can't resolve these itself). */
  client?: DossierClientSummary;
  vehicle?: DossierVehicleSummary;
  processTemplate?: DossierProcessTemplateSummary;
  /** Present only when eager-loaded server-side (dossier detail) — resolves assigneeId to a display name. */
  assignee?: DossierAssigneeSummary;
  /** Frozen at creation — never recomputed even if the source tariff changes afterward. Visible to the client portal too. */
  prix: number | null;
  totalPaye: number;
  resteDue: number;
  statutFinancier: FinancialStatus;
  /** Staff-only (DossiersRead) — always absent for the client-portal role, see DossierResource. */
  montantBase?: number | null;
  tarifSpecifique?: DossierTarifSpecifiqueSummary | null;
  paiements?: Paiement[];
  /** Staff-only (DossiersRead) — always absent for the client-portal role, see DossierResource §3.6. */
  totalFrais?: number;
  marge?: number | null;
  depenses?: Depense[];
  /** Staff-only, list responses only (see DossierController::index withCount) — mirrors the destroy() guard. */
  paiementsCount?: number;
  depensesCount?: number;
  /** Staff-only, list responses only — feeds Poste de travail's priority-action logic without
   * loading the full `documents` array on a list of dossiers (see dossier-priority-action.util.ts). */
  documentsManquantsCount?: number;
  documentsAValiderCount?: number;
}

export interface DossierFilter extends BaseFilter {
  status?: DossierStatus | 'active' | 'completed' | 'a_traiter';
  /** snake_case to match query-param convention (see VehicleFilter.client_id) — DossierController reads $request->query('client_id') etc. */
  client_id?: number;
  vehicle_id?: number;
  assignee_id?: number;
  titulaire_id?: number;
  process_template_id?: number;
  /** Filters on the dossier's current étape (etape_courante column) — only meaningful combined
   * with process_template_id, since étape codes are only unique within one process template. */
  etape_courante?: string;
  /** ISO date bounds (YYYY-MM-DD) on the dossier's created_at — Frais de dossier screen's month/year selector. */
  date_from?: string;
  date_to?: string;
  /** Comma-joined FinancialStatus values, plus the frontend-only 'prix_non_defini' sentinel — see financial-status.util.ts. Opt-in: DossierController only applies this filter when present. */
  financial_status?: string;
  /** Independent categorical filters (whereMonth/whereYear on created_at) — NOT a range, coexist with date_from/date_to. */
  month?: number;
  year?: number;
}
