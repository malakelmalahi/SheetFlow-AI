export type InferredColumnType = 'text' | 'number';

export interface ColumnSchema {
  name: string;
  inferredType: InferredColumnType;
}

export interface PreviewSnapshot {
  headers: string[];
  rows: Record<string, string>[];
  valid: boolean;
  finalRowCount: number;
}

export interface SessionState {
  sessionId: string;
  fileName: string;
  columns: ColumnSchema[];
  /** Immutable original dataset; all values stored as strings to preserve leading zeros. */
  originalRows: Record<string, string>[];
  lastApprovedPreview: PreviewSnapshot | null;
  hasPlanError: boolean;
  createdAt: number;
  lastAccessedAt: number;
}
