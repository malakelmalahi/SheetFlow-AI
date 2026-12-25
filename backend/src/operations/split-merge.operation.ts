import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

@Injectable()
export class SplitMergeOperation implements OperationHandler {
  readonly supportedTypes = ['split_column', 'merge_columns'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (op.type === 'split_column') {
      if (!op.column || !activeColumns.includes(op.column)) {
        return {
          code: 'INVALID_COLUMN_REFERENCE',
          message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
          column: op.column,
        };
      }

      if (typeof op.delimiter !== 'string' || op.delimiter.length === 0) {
        return {
          code: 'MISSING_PARAMETER',
          message: `split_column requires a non-empty 'delimiter'.`,
          column: op.column,
        };
      }

      if (!Array.isArray(op.newColumns) || op.newColumns.length === 0) {
        return {
          code: 'MISSING_PARAMETER',
          message: `split_column requires a non-empty 'newColumns' array.`,
          column: op.column,
        };
      }

      const seen = new Set<string>();
      for (const rawName of op.newColumns) {
        const name = typeof rawName === 'string' ? rawName.trim() : '';
        if (!name) {
          return {
            code: 'INVALID_COLUMN_NAME',
            message: 'New column names in split_column cannot be empty.',
            column: op.column,
          };
        }
        if (seen.has(name) || activeColumns.includes(name)) {
          return {
            code: 'INVALID_COLUMN_NAME',
            message: `Column '${name}' is duplicated or already exists.`,
            column: name,
          };
        }
        seen.add(name);
      }

      return null;
    }

    // merge_columns
    if (!Array.isArray(op.columns) || op.columns.length < 2) {
      return {
        code: 'MISSING_PARAMETER',
        message: `merge_columns requires at least 2 columns in 'columns'.`,
      };
    }

    for (const col of op.columns) {
      if (!col || !activeColumns.includes(col)) {
        return {
          code: 'INVALID_COLUMN_REFERENCE',
          message: `Column '${col ?? ''}' does not exist or was deleted in an earlier step.`,
          column: col,
        };
      }
    }

    const newCol = typeof op.newColumn === 'string' ? op.newColumn.trim() : '';
    if (!newCol) {
      return {
        code: 'INVALID_COLUMN_NAME',
        message: `merge_columns requires a non-empty 'newColumn' name.`,
      };
    }

    if (activeColumns.includes(newCol)) {
      return {
        code: 'INVALID_COLUMN_NAME',
        message: `Cannot create column '${newCol}' because a column with that name already exists.`,
        column: newCol,
      };
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): OperationExecutionResult {
    if (op.type === 'split_column') {
      const sourceCol = op.column!;
      const delimiter = op.delimiter!;
      const newCols = op.newColumns!.map((c) => c.trim());

      const nextColumns = [...activeColumns, ...newCols];
      const nextRows = rows.map((row) => {
        const updated = { ...row };
        const raw = row[sourceCol] ?? '';
        const parts = raw.split(delimiter);
        newCols.forEach((colName, idx) => {
          updated[colName] = (parts[idx] ?? '').trim();
        });
        return updated;
      });

      return {
        columns: nextColumns,
        rows: nextRows,
        excludedRows: 0,
        modifiedValues: rows.length * newCols.length,
      };
    }

    // merge_columns
    const cols = op.columns!;
    const delimiter = typeof op.delimiter === 'string' ? op.delimiter : ' ';
    const newCol = op.newColumn!.trim();

    const nextColumns = [...activeColumns, newCol];
    const nextRows = rows.map((row) => ({
      ...row,
      [newCol]: cols.map((c) => row[c] ?? '').join(delimiter),
    }));

    return {
      columns: nextColumns,
      rows: nextRows,
      excludedRows: 0,
      modifiedValues: rows.length,
    };
  }
}
