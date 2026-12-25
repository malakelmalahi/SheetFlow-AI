import { HttpStatus, Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { SheetFlowException } from '../common/sheetflow.exception';
import { ColumnSchema } from '../sessions/session.types';
import { CsvService } from './csv.service';

export type ExportFormat = 'csv' | 'xlsx' | 'json';

export interface ParsedTabularResult {
  columns: ColumnSchema[];
  rows: Record<string, string>[];
  availableSheets?: string[];
  selectedSheet?: string;
}

export interface StringifiedFileResult {
  buffer: Buffer;
  contentType: string;
  extension: ExportFormat;
}

@Injectable()
export class TabularFileService {
  constructor(private readonly csvService: CsvService) {}

  /**
   * Parses an uploaded .csv, .xlsx, or .json buffer into normalized string-valued rows.
   */
  async parseFile(
    buffer: Buffer,
    originalName: string,
    sheetName?: string,
  ): Promise<ParsedTabularResult> {
    const ext = this.getExtension(originalName);

    if (ext === '.csv' || ext === '') {
      return this.csvService.parseCsv(buffer);
    }
    if (ext === '.xlsx') {
      return this.parseXlsx(buffer, sheetName);
    }
    if (ext === '.json') {
      return this.parseJson(buffer);
    }

    throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
      code: 'UNSUPPORTED_FILE_FORMAT',
      message: `Unsupported file format '${ext}'. Supported formats are .csv, .xlsx, and .json.`,
    });
  }

  /**
   * Serializes approved preview headers and rows into CSV, XLSX, or JSON.
   */
  async stringifyFile(
    headers: string[],
    rows: Record<string, string>[],
    format: ExportFormat = 'csv',
  ): Promise<StringifiedFileResult> {
    if (format === 'csv') {
      const csvContent = this.csvService.stringifyCsv(headers, rows);
      return {
        buffer: Buffer.from(csvContent, 'utf-8'),
        contentType: 'text/csv; charset=utf-8',
        extension: 'csv',
      };
    }

    if (format === 'json') {
      const orderedRows = rows.map((row) => {
        const obj: Record<string, string> = {};
        for (const h of headers) {
          obj[h] = row[h] ?? '';
        }
        return obj;
      });
      return {
        buffer: Buffer.from(JSON.stringify(orderedRows, null, 2), 'utf-8'),
        contentType: 'application/json; charset=utf-8',
        extension: 'json',
      };
    }

    if (format === 'xlsx') {
      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet('SheetFlow Export');
      sheet.addRow(headers);
      for (const row of rows) {
        sheet.addRow(headers.map((h) => row[h] ?? ''));
      }
      const rawBuffer = await workbook.xlsx.writeBuffer();
      return {
        buffer: Buffer.from(rawBuffer),
        contentType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        extension: 'xlsx',
      };
    }

    throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
      code: 'INVALID_EXPORT_FORMAT',
      message: `Unsupported export format '${String(format)}'. Use csv, xlsx, or json.`,
    });
  }

  private async parseXlsx(
    buffer: Buffer,
    requestedSheetName?: string,
  ): Promise<ParsedTabularResult> {
    if (!buffer || buffer.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Uploaded Excel file is empty.',
      });
    }

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(buffer as unknown as ArrayBuffer);
    } catch {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'UNREADABLE_FILE',
        message: 'Uploaded file is not a valid or readable .xlsx workbook.',
      });
    }

    const availableSheets = workbook.worksheets.map((ws) => ws.name);
    if (availableSheets.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Excel workbook contains no worksheets.',
      });
    }

    const targetSheet = requestedSheetName
      ? workbook.getWorksheet(requestedSheetName)
      : workbook.worksheets[0];

    if (!targetSheet) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'SHEET_NOT_FOUND',
        message: `Worksheet '${requestedSheetName}' was not found in the Excel workbook.`,
      });
    }

    const extractedRows: Array<{
      cells: string[];
      nonMergedNonEmptyCount: number;
    }> = [];

    targetSheet.eachRow({ includeEmpty: false }, (row) => {
      const colCount = Math.max(row.cellCount, targetSheet.columnCount);
      const cells: string[] = [];
      let nonMergedNonEmptyCount = 0;

      for (let colIdx = 1; colIdx <= colCount; colIdx++) {
        const cell = row.getCell(colIdx);
        const isMergedSlave =
          cell.isMerged && cell.master && cell.address !== cell.master.address;
        const text = isMergedSlave ? '' : this.excelCellToString(cell.value);
        if (text.trim().length > 0) {
          nonMergedNonEmptyCount += 1;
        }
        cells.push(text);
      }

      if (nonMergedNonEmptyCount > 0) {
        extractedRows.push({ cells, nonMergedNonEmptyCount });
      }
    });

    // Skip leading title/banner rows (e.g. a merged title across A1:D1) when followed by a multi-column header row
    let headerRowIdx = 0;
    while (
      headerRowIdx + 2 < extractedRows.length &&
      extractedRows[headerRowIdx].nonMergedNonEmptyCount <= 1 &&
      extractedRows[headerRowIdx + 1].nonMergedNonEmptyCount >= 2
    ) {
      headerRowIdx += 1;
    }

    const tableRows = extractedRows.slice(headerRowIdx);
    if (tableRows.length < 2) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message:
          'Excel worksheet must contain a header row and at least one data row.',
      });
    }

    // Trim trailing empty header cells (common in formatted Excel sheets)
    const headerCells = [...tableRows[0].cells];
    while (
      headerCells.length > 0 &&
      headerCells[headerCells.length - 1].trim().length === 0
    ) {
      headerCells.pop();
    }

    const rawHeaders = headerCells.map((h) => String(h).trim());
    if (rawHeaders.length === 0 || rawHeaders.some((h) => h.length === 0)) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'UNREADABLE_FILE',
        message: 'Excel worksheet contains an empty column header.',
      });
    }

    this.assertUniqueHeaders(rawHeaders);

    const dataRows = tableRows.slice(1);
    const rows: Record<string, string>[] = dataRows.map(({ cells }) => {
      const row: Record<string, string> = {};
      rawHeaders.forEach((header, idx) => {
        row[header] = cells[idx] !== undefined ? cells[idx] : '';
      });
      return row;
    });

    const columns: ColumnSchema[] = rawHeaders.map((name) => ({
      name,
      inferredType: this.csvService.inferColumnType(rows, name),
    }));

    return {
      columns,
      rows,
      availableSheets,
      selectedSheet: targetSheet.name,
    };
  }

  private parseJson(buffer: Buffer): ParsedTabularResult {
    if (!buffer || buffer.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Uploaded JSON file is empty.',
      });
    }

    let content = buffer.toString('utf-8');
    if (content.charCodeAt(0) === 0xfeff) {
      content = content.slice(1);
    }

    if (content.trim().length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'Uploaded JSON file contains no data.',
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(content);
    } catch {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'UNREADABLE_FILE',
        message: 'Uploaded file is not valid JSON.',
      });
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'JSON file must contain a non-empty array of row objects.',
      });
    }

    const headerSet = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
          code: 'UNREADABLE_FILE',
          message: 'Every element in the JSON array must be a flat object.',
        });
      }
      for (const key of Object.keys(item as Record<string, unknown>)) {
        if (key.trim().length === 0) {
          throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
            code: 'UNREADABLE_FILE',
            message: 'JSON objects cannot contain empty property names.',
          });
        }
        headerSet.add(key);
      }
    }

    const rawHeaders = Array.from(headerSet);
    if (rawHeaders.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'JSON objects contain no columns.',
      });
    }

    const rows: Record<string, string>[] = parsed.map((item) => {
      const obj = item as Record<string, unknown>;
      const row: Record<string, string> = {};
      for (const header of rawHeaders) {
        const val = obj[header];
        if (val === null || val === undefined) {
          row[header] = '';
        } else if (typeof val === 'object') {
          row[header] = JSON.stringify(val);
        } else {
          row[header] = String(val);
        }
      }
      return row;
    });

    const columns: ColumnSchema[] = rawHeaders.map((name) => ({
      name,
      inferredType: this.csvService.inferColumnType(rows, name),
    }));

    return { columns, rows };
  }

  private assertUniqueHeaders(headers: string[]): void {
    const seen = new Set<string>();
    for (const header of headers) {
      if (seen.has(header)) {
        throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
          code: 'DUPLICATE_HEADERS',
          message: `Duplicate column header detected: '${header}'.`,
          column: header,
        });
      }
      seen.add(header);
    }
  }

  private excelCellToString(value: unknown): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (value instanceof Date) {
      return value.toISOString().slice(0, 10);
    }
    if (typeof value === 'object') {
      const obj = value as Record<string, unknown>;
      if (Array.isArray(obj.richText)) {
        return obj.richText
          .map((part) =>
            part && typeof part === 'object' && 'text' in part
              ? String((part as { text: unknown }).text ?? '')
              : '',
          )
          .join('');
      }
      if ('result' in obj) {
        return obj.result !== undefined && obj.result !== null
          ? this.excelCellToString(obj.result)
          : '';
      }
      if ('text' in obj) {
        return String(obj.text ?? '');
      }
      if ('error' in obj) {
        return String(obj.error ?? '');
      }
    }
    return String(value);
  }

  private getExtension(fileName: string): string {
    const idx = fileName.lastIndexOf('.');
    if (idx === -1) return '';
    return fileName.slice(idx).toLowerCase();
  }
}
