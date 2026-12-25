import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

const ARITHMETIC_OPERATORS = new Set(['+', '-', '*', '/']);

@Injectable()
export class ComputedColumnOperation implements OperationHandler {
  readonly supportedTypes = ['computed_column'] as const;

  validate(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): ValidationIssue | null {
    const newCol = typeof op.newColumn === 'string' ? op.newColumn.trim() : '';
    if (!newCol) {
      return {
        code: 'INVALID_COLUMN_NAME',
        message: `computed_column requires a non-empty 'newColumn' name.`,
      };
    }

    if (activeColumns.includes(newCol)) {
      return {
        code: 'INVALID_COLUMN_NAME',
        message: `Cannot create computed column '${newCol}' because it already exists.`,
        column: newCol,
      };
    }

    if (!op.leftColumn || !activeColumns.includes(op.leftColumn)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Left column '${op.leftColumn ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.leftColumn,
      };
    }

    if (!op.operator || !ARITHMETIC_OPERATORS.has(op.operator)) {
      return {
        code: 'INVALID_PARAMETER',
        message: `Unsupported arithmetic operator '${String(op.operator ?? '')}'. Use '+', '-', '*', or '/'.`,
      };
    }

    const hasRightCol =
      typeof op.rightColumn === 'string' && op.rightColumn.trim().length > 0;
    const hasRightVal =
      op.rightValue !== undefined &&
      op.rightValue !== null &&
      String(op.rightValue).trim() !== '';

    if (!hasRightCol && !hasRightVal) {
      return {
        code: 'MISSING_PARAMETER',
        message: `computed_column requires either 'rightColumn' or 'rightValue'.`,
      };
    }

    if (hasRightCol && !activeColumns.includes(op.rightColumn!)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Right column '${op.rightColumn}' does not exist or was deleted in an earlier step.`,
        column: op.rightColumn,
      };
    }

    let constantRight: number | null = null;
    if (!hasRightCol && hasRightVal) {
      constantRight = Number(op.rightValue);
      if (!Number.isFinite(constantRight)) {
        return {
          code: 'NON_NUMERIC_VALUE',
          message: `rightValue '${String(op.rightValue)}' must be a finite number.`,
        };
      }
      if (op.operator === '/' && constantRight === 0) {
        return {
          code: 'DIVISION_BY_ZERO',
          message: 'Cannot divide by zero in computed_column.',
        };
      }
    }

    const offendingLeft: Array<{ rowIndex: number; value: string }> = [];
    const offendingRight: Array<{ rowIndex: number; value: string }> = [];
    const divZeroRows: Array<{ rowIndex: number; value: string }> = [];

    for (let i = 0; i < rows.length; i++) {
      const leftRaw = (rows[i][op.leftColumn] ?? '').trim();
      if (leftRaw !== '' && !Number.isFinite(Number(leftRaw))) {
        offendingLeft.push({ rowIndex: i + 1, value: leftRaw });
      }

      if (hasRightCol) {
        const rightRaw = (rows[i][op.rightColumn!] ?? '').trim();
        if (rightRaw !== '') {
          const rNum = Number(rightRaw);
          if (!Number.isFinite(rNum)) {
            offendingRight.push({ rowIndex: i + 1, value: rightRaw });
          } else if (op.operator === '/' && rNum === 0) {
            divZeroRows.push({ rowIndex: i + 1, value: rightRaw });
          }
        }
      }
    }

    if (offendingLeft.length > 0) {
      return {
        code: 'NON_NUMERIC_VALUE',
        message: `Column '${op.leftColumn}' contains non-numeric values.`,
        column: op.leftColumn,
        offendingValues: offendingLeft.slice(0, 5),
      };
    }

    if (offendingRight.length > 0) {
      return {
        code: 'NON_NUMERIC_VALUE',
        message: `Column '${op.rightColumn}' contains non-numeric values.`,
        column: op.rightColumn,
        offendingValues: offendingRight.slice(0, 5),
      };
    }

    if (divZeroRows.length > 0) {
      return {
        code: 'DIVISION_BY_ZERO',
        message: `Column '${op.rightColumn}' contains zero values during division.`,
        column: op.rightColumn,
        offendingValues: divZeroRows.slice(0, 5),
      };
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): OperationExecutionResult {
    const newCol = op.newColumn!.trim();
    const leftCol = op.leftColumn!;
    const hasRightCol =
      typeof op.rightColumn === 'string' && op.rightColumn.trim().length > 0;
    const constantRight = hasRightCol ? 0 : Number(op.rightValue);

    const nextColumns = [...activeColumns, newCol];
    const nextRows = rows.map((row) => {
      const leftRaw = (row[leftCol] ?? '').trim();
      if (leftRaw === '') {
        return { ...row, [newCol]: '' };
      }

      const leftNum = Number(leftRaw);
      let rightNum: number;
      if (hasRightCol) {
        const rightRaw = (row[op.rightColumn!] ?? '').trim();
        if (rightRaw === '') {
          return { ...row, [newCol]: '' };
        }
        rightNum = Number(rightRaw);
      } else {
        rightNum = constantRight;
      }

      let result = 0;
      switch (op.operator) {
        case '+':
          result = leftNum + rightNum;
          break;
        case '-':
          result = leftNum - rightNum;
          break;
        case '*':
          result = leftNum * rightNum;
          break;
        case '/':
          result = leftNum / rightNum;
          break;
      }

      // Avoid IEEE-754 noise like 0.1 + 0.2 = 0.30000000000000004
      const cleanResult = Number(result.toFixed(10));
      return {
        ...row,
        [newCol]: String(cleanResult),
      };
    });

    return {
      columns: nextColumns,
      rows: nextRows,
      excludedRows: 0,
      modifiedValues: rows.length,
    };
  }
}
