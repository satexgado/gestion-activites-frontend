/** The five work queues of "Poste de travail — Par action". A dossier sits in at most one: the one of its next action (see ActionQueueClassifier server-side). */
export type ActionQueueId = 'valider_pieces' | 'ajouter_pieces' | 'confirmer_prix' | 'enregistrer_paiement' | 'etape_suivante';

export interface ActionQueueSummary {
  id: ActionQueueId;
  label: string;
  hint: string;
  count: number;
}

export interface ActionQueueStep {
  code: string;
  label: string;
}

export interface ActionQueueDossier {
  id: number;
  reference: string;
  clientId: number;
  /** Concurrent-edit token — sent as If-Unmodified-Since by confirm-prix / advance. */
  updatedAt: string;
  createdAt: string;
  clientNom: string;
  demarche: string | null;
  plaque: string | null;
  etapeCourante: ActionQueueStep | null;
  /** Null on the last étape — advancing finalises the dossier. */
  etapeSuivante: ActionQueueStep | null;
}

export interface ActionQueueValidateDocument {
  id: number;
  type: string | null;
  statut: string;
  fichierId: number | null;
  uploadedAt: string | null;
}

export interface ActionQueueMissingDocument {
  id: number;
  type: string | null;
  /** 'manquant' or 'rejete'. */
  statut: string;
  commentaire: string | null;
  /** Null: no étape of its own — only required before finalisation. */
  etapeRequise: ActionQueueStep | null;
  extensionsAutorisees: string[] | null;
  tailleMaxMo: number | null;
}

export interface ActionQueueItem {
  /** Unique within a queue: "dossierId" or "dossierId-documentId" for the piece queues. */
  key: string;
  dossier: ActionQueueDossier;
  document?: ActionQueueValidateDocument | ActionQueueMissingDocument;
  prix?: { totalPaye: number; tarifIndicatif: { libelle: string; montant: number } | null };
  paiement?: { prix: number; totalPaye: number; resteDue: number };
  motif?: string;
}

export interface ActionQueueItems {
  data: ActionQueueItem[];
  meta: { total: number; capped: boolean };
}
