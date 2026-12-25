import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

@Injectable()
export class FillMissingOperation implements OperationHandler {
  readonly supportedTypes = ['fill_missing'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    const strategy = op.strategy ?? 'value';
    if (strategy !== 'value' && strategy !== 'drop_row') {
      return {
        code: 'INVALID_PARAMETER',
        message: `Invalid fill_missing strategy '${String(strategy)}'. Use 'value' or 'drop_row'.`,
        column: op.column,
      };
    }

    if (
      strategy === 'value' &&
      (op.value === undefined || op.value === null)
    ) {
      return {
        code: 'MISSING_PARAMETER',
        message: `fill_missing with strategy 'value' requires a replacement 'value'.`,
        column: op.column,
      };
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): OperationExecutionResult {
    const column = op.column!;
    const strategy = op.strategy ?? 'value';

    if (strategy === 'drop_row') {
      const nextRows: Record<string, string>[] = [];
      let excludedRows = 0;
      for (const row of rows) {
        if ((row[column] ?? '').trim() === '') {
          excludedRows += 1;
        } else {
          nextRows.push({ ...row });
        }
      }
      return {
        columns: [...activeColumns],
        rows: nextRows,
        excludedRows,
        modifiedValues: 0,
      };
    }

    const fillVal = String(op.value ?? '');
    let modifiedValues = 0;
    const nextRows = rows.map((row) => {
      const current = row[column] ?? '';
      if (current.trim() === '') {
        if (current !== fillVal) {
          modifiedValues += 1;
        }
        return { ...row, [column]: fillVal };
      }
      return { ...row };
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: 0,
      modifiedValues,
    };
  }
}
