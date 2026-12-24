import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

@Injectable()
export class TrimOperation implements OperationHandler {
  readonly supportedTypes = ['trim'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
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
    let modifiedValues = 0;

    const nextRows = rows.map((row) => {
      const original = row[column] ?? '';
      const trimmed = String(original).trim();
      if (trimmed !== original) {
        modifiedValues += 1;
      }
      return {
        ...row,
        [column]: trimmed,
      };
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: 0,
      modifiedValues,
    };
  }
}
