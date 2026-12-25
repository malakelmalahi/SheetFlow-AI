export type OperationType =
  | 'trim'
  | 'keep'
  | 'exclude'
  | 'deduplicate'
  | 'sort_text'
  | 'sort_numeric'
  | 'rename_column'
  | 'delete_column'
  | 'normalize_date'
  | 'normalize_phone'
  | 'normalize_currency'
  | 'fill_missing'
  | 'split_column'
  | 'merge_columns'
  | 'computed_column'
  | 'fuzzy_deduplicate';

export interface OperationStep {
  type: string;
  column?: string;
  columns?: string[];
  value?: string | number;
  operator?: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | '+' | '-' | '*' | '/';
  keep?: 'first' | 'last';
  order?: 'asc' | 'desc';
  newName?: string;
  newColumn?: string;
  newColumns?: string[];
  delimiter?: string;
  targetFormat?: string;
  countryCode?: string;
  strategy?: 'value' | 'drop_row';
  leftColumn?: string;
  rightColumn?: string;
  rightValue?: number | string;
  threshold?: number;
  enabled?: boolean;
  [key: string]: unknown;
}

export interface ValidationIssue {
  code: string;
  message: string;
  column?: string;
  offendingValues?: Array<{ rowIndex: number; value: string }>;
}

export interface OperationExecutionResult {
  columns: string[];
  rows: Record<string, string>[];
  excludedRows: number;
  modifiedValues: number;
}

export interface OperationHandler {
  readonly supportedTypes: readonly string[];
  validate(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): ValidationIssue | null;
  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): OperationExecutionResult;
}
