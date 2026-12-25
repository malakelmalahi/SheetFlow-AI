import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

@Injectable()
export class NormalizeContactOperation implements OperationHandler {
  readonly supportedTypes = ['normalize_phone', 'normalize_currency'] as const;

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

    const offendingValues: Array<{ rowIndex: number; value: string }> = [];

    if (op.type === 'normalize_phone') {
      for (let i = 0; i < rows.length; i++) {
        const raw = (rows[i][op.column] ?? '').trim();
        if (raw === '') continue;
        const normalized = this.cleanPhone(raw, op.countryCode);
        const digitsOnly = normalized.replace(/\D/g, '');
        if (!/^\+?\d{5,15}$/.test(normalized) || digitsOnly.length < 5) {
          offendingValues.push({ rowIndex: i + 1, value: raw });
          if (offendingValues.length >= 5) break;
        }
      }
      if (offendingValues.length > 0) {
        return {
          code: 'INVALID_PHONE_VALUE',
          message: `Column '${op.column}' contains invalid phone numbers.`,
          column: op.column,
          offendingValues,
        };
      }
      return null;
    }

    // normalize_currency
    for (let i = 0; i < rows.length; i++) {
      const raw = (rows[i][op.column] ?? '').trim();
      if (raw === '') continue;
      if (this.cleanCurrency(raw) === null) {
        offendingValues.push({ rowIndex: i + 1, value: raw });
        if (offendingValues.length >= 5) break;
      }
    }
    if (offendingValues.length > 0) {
      return {
        code: 'INVALID_CURRENCY_VALUE',
        message: `Column '${op.column}' contains non-numeric currency values.`,
        column: op.column,
        offendingValues,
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
    let modifiedValues = 0;

    const nextRows = rows.map((row) => {
      const original = row[column] ?? '';
      const trimmed = original.trim();
      if (trimmed === '') {
        return { ...row };
      }

      const nextValue =
        op.type === 'normalize_phone'
          ? this.cleanPhone(trimmed, op.countryCode)
          : this.cleanCurrency(trimmed)!;

      if (nextValue !== original) {
        modifiedValues += 1;
      }

      return {
        ...row,
        [column]: nextValue,
      };
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: 0,
      modifiedValues,
    };
  }

  private cleanPhone(raw: string, countryCode?: string): string {
    let cleaned = raw.replace(/[\s\-().]/g, '');
    if (cleaned.startsWith('00')) {
      cleaned = `+${cleaned.slice(2)}`;
    }

    const normalizedCode =
      typeof countryCode === 'string' && countryCode.trim()
        ? countryCode.trim().startsWith('+')
          ? countryCode.trim()
          : `+${countryCode.trim()}`
        : undefined;

    if (normalizedCode && !cleaned.startsWith('+')) {
      if (cleaned.startsWith('0')) {
        cleaned = `${normalizedCode}${cleaned.slice(1)}`;
      } else {
        cleaned = `${normalizedCode}${cleaned}`;
      }
    }

    return cleaned;
  }

  private cleanCurrency(raw: string): string | null {
    let s = raw.trim();
    let isNegative = false;

    if (s.startsWith('(') && s.endsWith(')')) {
      isNegative = true;
      s = s.slice(1, -1).trim();
    }

    // Remove common currency symbols, ISO codes, Arabic currency labels, commas, and spaces
    s = s
      .replace(/[$€£¥₪]/g, '')
      .replace(/\b(SAR|USD|EUR|GBP|AED|JOD|EGP|KWD|QAR|BHD|OMR)\b/gi, '')
      .replace(/(ر\.س|ريال|دولار)/g, '')
      .replace(/[\s,]/g, '');

    if (s === '' || s === '-' || s === '+') {
      return null;
    }

    const num = Number(s);
    if (!Number.isFinite(num)) {
      return null;
    }

    const finalNum = isNegative ? -Math.abs(num) : num;
    return String(finalNum);
  }
}
