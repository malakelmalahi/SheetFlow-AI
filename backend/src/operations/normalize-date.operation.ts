import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

const SUPPORTED_DATE_FORMATS = new Set([
  'YYYY-MM-DD',
  'DD/MM/YYYY',
  'MM/DD/YYYY',
  'YYYY/MM/DD',
]);

interface DateParts {
  year: number;
  month: number;
  day: number;
}

@Injectable()
export class NormalizeDateOperation implements OperationHandler {
  readonly supportedTypes = ['normalize_date'] as const;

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

    const targetFormat =
      typeof op.targetFormat === 'string' && op.targetFormat.trim()
        ? op.targetFormat.trim()
        : 'YYYY-MM-DD';

    if (!SUPPORTED_DATE_FORMATS.has(targetFormat)) {
      return {
        code: 'INVALID_PARAMETER',
        message: `Unsupported targetFormat '${targetFormat}'. Use YYYY-MM-DD, DD/MM/YYYY, MM/DD/YYYY, or YYYY/MM/DD.`,
        column: op.column,
      };
    }

    const offendingValues: Array<{ rowIndex: number; value: string }> = [];
    for (let i = 0; i < rows.length; i++) {
      const raw = (rows[i][op.column] ?? '').trim();
      if (raw === '') continue;
      if (!this.parseDateParts(raw)) {
        offendingValues.push({ rowIndex: i + 1, value: raw });
        if (offendingValues.length >= 5) break;
      }
    }

    if (offendingValues.length > 0) {
      return {
        code: 'INVALID_DATE_VALUE',
        message: `Column '${op.column}' contains unparseable date values.`,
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
    const targetFormat =
      typeof op.targetFormat === 'string' && op.targetFormat.trim()
        ? op.targetFormat.trim()
        : 'YYYY-MM-DD';
    let modifiedValues = 0;

    const nextRows = rows.map((row) => {
      const original = row[column] ?? '';
      const trimmed = original.trim();
      if (trimmed === '') {
        return { ...row };
      }

      const parts = this.parseDateParts(trimmed)!;
      const formatted = this.formatDate(parts, targetFormat);
      if (formatted !== original) {
        modifiedValues += 1;
      }

      return {
        ...row,
        [column]: formatted,
      };
    });

    return {
      columns: [...activeColumns],
      rows: nextRows,
      excludedRows: 0,
      modifiedValues,
    };
  }

  private parseDateParts(raw: string): DateParts | null {
    // Strip ISO time suffix if present (e.g. 2025-03-14T10:30:00Z)
    const dateOnly = raw.includes('T') ? raw.split('T')[0].trim() : raw.trim();

    // YYYY-MM-DD or YYYY/MM/DD
    let match = dateOnly.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
    if (match) {
      return this.buildValidDate(
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
      );
    }

    // DD-MM-YYYY, DD/MM/YYYY, MM-DD-YYYY, MM/DD/YYYY
    match = dateOnly.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (match) {
      const first = Number(match[1]);
      const second = Number(match[2]);
      const year = Number(match[3]);

      if (first > 12) {
        return this.buildValidDate(year, second, first);
      }
      if (second > 12) {
        return this.buildValidDate(year, first, second);
      }
      // Ambiguous (both <= 12): default to DD/MM/YYYY
      return this.buildValidDate(year, second, first);
    }

    return null;
  }

  private buildValidDate(
    year: number,
    month: number,
    day: number,
  ): DateParts | null {
    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1) {
      return null;
    }
    const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    if (day > maxDay) {
      return null;
    }
    return { year, month, day };
  }

  private formatDate(parts: DateParts, format: string): string {
    const yyyy = String(parts.year).padStart(4, '0');
    const mm = String(parts.month).padStart(2, '0');
    const dd = String(parts.day).padStart(2, '0');

    switch (format) {
      case 'DD/MM/YYYY':
        return `${dd}/${mm}/${yyyy}`;
      case 'MM/DD/YYYY':
        return `${mm}/${dd}/${yyyy}`;
      case 'YYYY/MM/DD':
        return `${yyyy}/${mm}/${dd}`;
      case 'YYYY-MM-DD':
      default:
        return `${yyyy}-${mm}-${dd}`;
    }
  }
}
