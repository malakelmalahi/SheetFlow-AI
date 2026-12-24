import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

@Injectable()
export class SortOperation implements OperationHandler {
  readonly supportedTypes = ['sort_text', 'sort_numeric'] as const;

  validate(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    const order = op.order ?? 'asc';
    if (order !== 'asc' && order !== 'desc') {
      return {
        code: 'INVALID_OPERATION_PARAMS',
        message: `Sort 'order' must be 'asc' or 'desc', received '${String(order)}'.`,
        column: op.column,
      };
    }

    if (op.type === 'sort_numeric') {
      const offendingValues: Array<{ rowIndex: number; value: string }> = [];
      rows.forEach((row, idx) => {
        const raw = (row[op.column!] ?? '').trim();
        if (raw !== '' && !Number.isFinite(Number(raw))) {
          offendingValues.push({ rowIndex: idx, value: row[op.column!] ?? '' });
        }
      });

      if (offendingValues.length > 0) {
        return {
          code: 'INCOMPATIBLE_VALUE_TYPE',
          message: `Column '${op.column}' contains non-numeric values incompatible with numeric sort.`,
          column: op.column,
          offendingValues: offendingValues.slice(0, 10),
        };
      }
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ) {
    const column = op.column!;
    const order = op.order ?? 'asc';
    const direction = order === 'desc' ? -1 : 1;
    const isNumeric = op.type === 'sort_numeric';

    // Array.prototype.sort is guaranteed stable in ES2019+, preserving relative order of equal values.
    const nextRows = [...rows].sort((a, b) => {
      const rawA = a[column] ?? '';
      const rawB = b[column] ?? '';

      if (isNumeric) {
        const emptyA = rawA.trim() === '';
        const emptyB = rawB.trim() === '';
        if (emptyA && emptyB) return 0;
        if (emptyA) return 1;
        if (emptyB) return -1;

        const diff = Number(rawA) - Number(rawB);
        return diff === 0 ? 0 : diff * direction;
      }

      if (rawA === rawB) return 0;
      return rawA.localeCompare(rawB) * direction;
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: 0,
      modifiedValues: 0,
    };
  }
}
