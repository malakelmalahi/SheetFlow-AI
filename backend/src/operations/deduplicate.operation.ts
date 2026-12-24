import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

@Injectable()
export class DeduplicateOperation implements OperationHandler {
  readonly supportedTypes = ['deduplicate'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    const keep = op.keep ?? 'first';
    if (keep !== 'first' && keep !== 'last') {
      return {
        code: 'INVALID_OPERATION_PARAMS',
        message: `Deduplicate 'keep' must be 'first' or 'last', received '${String(keep)}'.`,
        column: op.column,
      };
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ) {
    const column = op.column!;
    const keep = op.keep ?? 'first';

    let nextRows: Record<string, string>[];

    if (keep === 'first') {
      const seen = new Set<string>();
      nextRows = rows.filter((row) => {
        const val = row[column] ?? '';
        // Ignore empty values in comparison column
        if (val.trim() === '') return true;
        if (seen.has(val)) return false;
        seen.add(val);
        return true;
      });
    } else {
      const lastIndexByValue = new Map<string, number>();
      rows.forEach((row, index) => {
        const val = row[column] ?? '';
        if (val.trim() !== '') {
          lastIndexByValue.set(val, index);
        }
      });

      nextRows = rows.filter((row, index) => {
        const val = row[column] ?? '';
        if (val.trim() === '') return true;
        return lastIndexByValue.get(val) === index;
      });
    }

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: rows.length - nextRows.length,
      modifiedValues: 0,
    };
  }
}
