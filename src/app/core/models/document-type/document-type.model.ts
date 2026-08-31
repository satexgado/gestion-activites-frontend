export interface DocumentType {
  id: number;
  code: string;
  label: string;
  description?: string;
  obligatoire: boolean;
  extensionsAutorisees: string[];
  tailleMaxMo: number;
  actif: boolean;
  /** Type "par défaut" — code/libellé figés, voir DocumentTypeController::update(). */
  verrouille: boolean;
  /** Only present on list responses — mirrors destroy()'s other 2 guard conditions. */
  usedByTemplateCount?: number;
  usedByDocumentCount?: number;
  createdAt: string;
  updatedAt: string;
}
