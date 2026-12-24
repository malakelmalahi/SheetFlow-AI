import { Injectable } from '@nestjs/common';
import { OperationHandler, OperationStep, ValidationIssue } from './operation.interface';

const NUMERIC_OPERATORS = new Set(['gt', 'gte', 'lt', 'lte']);
const ALL_OPERATORS = new Set(['eq', 'neq', 'gt', 'gte', 'lt', 'lte']);

@Injectable()
export class FilterOperation implements OperationHandler {
  readonly supportedTypes = ['keep', 'exclude'] as const;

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

    const operator = op.operator ?? 'eq';
    if (!ALL_OPERATORS.has(operator)) {
      return {
        code: 'INVALID_OPERATION_PARAMS',
        message: `Unsupported filter operator '${operator}'.`,
        column: op.column,
      };
    }

    if (op.value === undefined || op.value === null) {
      return {
        code: 'INVALID_OPERATION_PARAMS',
        message: `Filter operation on column '${op.column}' requires a comparison value.`,
        column: op.column,
      };
    }

    const isNumericComparison =
      NUMERIC_OPERATORS.has(operator) || typeof op.value === 'number';

    if (isNumericComparison) {
      const targetNum = Number(op.value);
      if (String(op.value).trim() === '' || !Number.isFinite(targetNum)) {
        return {
          code: 'INCOMPATIBLE_VALUE_TYPE',
          message: `Filter value '${String(op.value)}' is not a valid number for numeric comparison.`,
          column: op.column,
        };
      }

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
          message: `Column '${op.column}' contains non-numeric values incompatible with numeric filter.`,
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
    const operator = op.operator ?? 'eq';
    const isExclude = op.type === 'exclude';
    const isNumeric = NUMERIC_OPERATORS.has(operator) || typeof op.value === 'number';
    const targetNum = isNumeric ? Number(op.value) : NaN;
    const targetText = String(op.value ?? '');

    const nextRows = rows.filter((row) => {
      const cell = row[column] ?? '';
      let matches = false;

      if (isNumeric) {
        const trimmed = cell.trim();
        if (trimmed === '') {
          matches = false;
        } else {
          const cellNum = Number(trimmed);
          switch (operator) {
            case 'eq':
              matches = cellNum === targetNum;
              break;
            case 'neq':
              matches = cellNum !== targetNum;
              break;
            case 'gt':
              matches = cellNum > targetNum;
              break;
            case 'gte':
              matches = cellNum >= targetNum;
              break;
            case 'lt':
              matches = cellNum < targetNum;
              break;
            case 'lte':
              matches = cellNum <= targetNum;
              break;
          }
        }
      } else {
        matches = operator === 'neq' ? cell !== targetText : cell === targetText;
      }

      return isExclude ? !matches : matches;
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: rows.length - nextRows.length,
      modifiedValues: 0,
    };
  }
}
