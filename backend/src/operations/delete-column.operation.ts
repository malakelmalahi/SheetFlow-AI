import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

@Injectable()
export class DeleteColumnOperation implements OperationHandler {
  readonly supportedTypes = ['delete_column'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    if (activeColumns.length <= 1) {
      return {
        code: 'DELETE_LAST_COLUMN_FORBIDDEN',
        message: `Cannot delete '${op.column}' because it is the last remaining column.`,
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
    const nextColumns = activeColumns.filter((col) => col !== column);
    const nextRows = rows.map((row) => {
      const updated: Record<string, string> = {};
      for (const col of nextColumns) {
        updated[col] = row[col] ?? '';
      }
      return updated;
    });

    return {
      columns: nextColumns,
      rows: nextRows,
      excludedRows: 0,
      modifiedValues: 0,
    };
  }
}
