import { HttpStatus, Injectable } from '@nestjs/common';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';
import { SheetFlowException } from '../common/sheetflow.exception';
import { ColumnSchema, InferredColumnType } from '../sessions/session.types';

export interface ParsedCsvResult {
  columns: ColumnSchema[];
  rows: Record<string, string>[];
}

@Injectable()
export class CsvService {
  /**
   * Parses an uploaded CSV buffer, validating readability, non-emptiness, and unique headers.
   * Preserves all cell values as strings (e.g., leading-zero IDs like "00123").
   */
  parseCsv(buffer: Buffer): ParsedCsvResult {
    if (!buffer || buffer.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Uploaded CSV file is empty.',
      });
    }

    let content = buffer.toString('utf-8');
    if (content.charCodeAt(0) === 0xfeff) {
      content = content.slice(1);
    }

    if (content.trim().length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Uploaded CSV file contains no data.',
      });
    }

    let records: string[][];
    try {
      records = parse(content, {
        columns: false,
        skip_empty_lines: true,
        relax_column_count: false,
        bom: true,
      }) as string[][];
    } catch {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'UNREADABLE_CSV',
        message: 'Uploaded file is not a valid or readable CSV.',
      });
    }

    if (!records || records.length < 2) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'CSV file must contain a header row and at least one data row.',
      });
    }

    const rawHeaders = records[0].map((h) => String(h));
    if (rawHeaders.some((h) => h.trim().length === 0)) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'UNREADABLE_CSV',
        message: 'CSV file contains an empty column header.',
      });
    }

    const seenHeaders = new Set<string>();
    for (const header of rawHeaders) {
      if (seenHeaders.has(header)) {
        throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
          code: 'DUPLICATE_HEADERS',
          message: `Duplicate column header detected: '${header}'.`,
          column: header,
        });
      }
      seenHeaders.add(header);
    }

    const dataRows = records.slice(1);
    const rows: Record<string, string>[] = dataRows.map((cells) => {
      const row: Record<string, string> = {};
      rawHeaders.forEach((header, idx) => {
        row[header] = cells[idx] !== undefined ? String(cells[idx]) : '';
      });
      return row;
    });

    const columns: ColumnSchema[] = rawHeaders.map((name) => ({
      name,
      inferredType: this.inferColumnType(rows, name),
    }));

    return { columns, rows };
  }

  /**
   * Generates a UTF-8 CSV string matching the approved preview headers and rows.
   */
  stringifyCsv(headers: string[], rows: Record<string, string>[]): string {
    const sanitizedRows = rows.map((row) => {
      const out: Record<string, string> = {};
      for (const header of headers) {
        out[header] = this.sanitizeFormulaPrefix(row[header] ?? '');
      }
      return out;
    });

    return stringify(sanitizedRows, {
      header: true,
      columns: headers,
    });
  }

  private inferColumnType(
    rows: Record<string, string>[],
    columnName: string,
  ): InferredColumnType {
    let hasNonEmpty = false;
    for (const row of rows) {
      const raw = (row[columnName] ?? '').trim();
      if (raw === '') continue;
      hasNonEmpty = true;
      // Preserve leading-zero identifiers (e.g. "00123") as text
      if (/^0\d+/.test(raw)) {
        return 'text';
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        return 'text';
      }
    }
    return hasNonEmpty ? 'number' : 'text';
  }

  private sanitizeFormulaPrefix(value: string): string {
    if (value.length === 0) return value;
    const firstChar = value[0];
    if (
      (firstChar === '=' || firstChar === '+' || firstChar === '-' || firstChar === '@') &&
      !Number.isFinite(Number(value))
    ) {
      return `'${value}`;
    }
    return value;
  }
}
