export type Locale = 'ar' | 'en';

export type InferredColumnType = 'text' | 'number';

export interface ColumnSchema {
  name: string;
  inferredType: InferredColumnType;
}

export type ExportFormat = 'csv' | 'xlsx' | 'json';

export interface UploadSessionResponse {
  sessionId: string;
  fileName: string;
  rowCount: number;
  columns: ColumnSchema[];
  sampleRows: Record<string, string>[];
  availableSheets?: string[];
  selectedSheet?: string;
}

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

export type FilterOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte';
export type ArithmeticOperator = '+' | '-' | '*' | '/';

export interface OperationStep {
  type: OperationType | string;
  column?: string;
  columns?: string[];
  value?: string | number;
  operator?: FilterOperator | ArithmeticOperator;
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
}

export type InterpretResponse =
  | {
      status: 'success';
      operations: OperationStep[];
    }
  | {
      status: 'needs_clarification';
      question: string;
      missingFields: string[];
    }
  | {
      status: 'unsupported';
      message: string;
    };

export interface StepExecutionMetric {
  stepIndex: number;
  type: string;
  enabled: boolean;
  remainingRows: number;
  excludedRows: number;
  modifiedValues: number;
}

export interface PreviewResult {
  valid: boolean;
  originalRowCount: number;
  finalRowCount: number;
  allRowsFilteredWarning: boolean;
  columns: string[];
  steps: StepExecutionMetric[];
  beforeSample: Record<string, string>[];
  afterSample: Record<string, string>[];
}

export interface TemplateRecord {
  id: string;
  name: string;
  operations_json: OperationStep[];
  required_columns_json: string[];
  created_at: string;
}

export interface CreateTemplatePayload {
  name: string;
  operations: OperationStep[];
  requiredColumns?: string[];
}

export interface OffendingValue {
  rowIndex: number;
  value: string;
}

export interface SheetFlowApiErrorPayload {
  code: string;
  message: string;
  stepIndex?: number;
  column?: string;
  offendingValues?: OffendingValue[];
  missingColumns?: string[];
  availableColumns?: string[];
}
