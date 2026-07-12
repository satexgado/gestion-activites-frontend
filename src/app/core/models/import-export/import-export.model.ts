export type ImportEntity = 'clients' | 'vehicles' | 'dossiers';

export type ImportRowStatus = 'valid' | 'warning' | 'error';

export interface ImportPreviewRow {
  rowNumber: number;
  status: ImportRowStatus;
  messages: string[];
  data: Record<string, unknown>;
}

export interface ImportPreviewResult {
  previewToken: string;
  entity: ImportEntity;
  originalFilename: string;
  totalRows: number;
  validCount: number;
  warningCount: number;
  errorCount: number;
  rows: ImportPreviewRow[];
}

export interface ImportCommitResult {
  importLogId: number;
}

export type ImportLogStatus = 'processing' | 'success' | 'partial' | 'failed';

export interface ImportLogError {
  row: number;
  message: string;
  data?: Record<string, unknown>;
}

export interface ImportLog {
  id: number;
  entityType: ImportEntity;
  /** 'import' (default, existing rows) | 'export' (reporting module's async CSV/Excel/PDF generation). */
  direction?: 'import' | 'export';
  originalFilename: string;
  status: ImportLogStatus;
  totalRows: number;
  processedRows: number;
  successCount: number;
  errorCount: number;
  errors: ImportLogError[];
  /** Only set once an export (direction='export') reaches status 'success'. */
  outputFilename?: string | null;
  actorName: string;
  createdAt: string;
}
