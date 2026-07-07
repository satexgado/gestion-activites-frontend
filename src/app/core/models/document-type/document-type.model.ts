export interface DocumentType {
  id: number;
  code: string;
  label: string;
  description?: string;
  obligatoire: boolean;
  extensionsAutorisees: string[];
  tailleMaxMo: number;
  actif: boolean;
  createdAt: string;
  updatedAt: string;
}
