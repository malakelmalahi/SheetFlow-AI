import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

@Injectable()
export class RenameColumnOperation implements OperationHandler {
  readonly supportedTypes = ['rename_column'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    const newName = typeof op.newName === 'string' ? op.newName.trim() : '';
    if (newName.length === 0) {
      return {
        code: 'INVALID_RENAME',
        message: `New column name for '${op.column}' cannot be empty.`,
        column: op.column,
      };
    }

    if (newName !== op.column && activeColumns.includes(newName)) {
      return {
        code: 'INVALID_RENAME',
        message: `Cannot rename '${op.column}' to '${newName}' because a column with that name already exists.`,
        column: newName,
      };
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ) {
    const oldName = op.column!;
    const newName = op.newName!.trim();

    if (oldName === newName) {
      return {
        columns: [...activeColumns],
        rows: rows.map((r) => ({ ...r })),
        excludedRows: 0,
        modifiedValues: 0,
      };
    }

    const nextColumns = activeColumns.map((col) => (col === oldName ? newName : col));
    const nextRows = rows.map((row) => {
      const updated: Record<string, string> = {};
      for (const col of activeColumns) {
        const targetKey = col === oldName ? newName : col;
        updated[targetKey] = row[col] ?? '';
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
