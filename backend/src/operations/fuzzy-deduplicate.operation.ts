import { Injectable } from '@nestjs/common';
import {
  OperationExecutionResult,
  OperationHandler,
  OperationStep,
  ValidationIssue,
} from './operation.interface';

const DEFAULT_SIMILARITY_THRESHOLD = 0.85;

@Injectable()
export class FuzzyDeduplicateOperation implements OperationHandler {
  readonly supportedTypes = ['fuzzy_deduplicate'] as const;

  validate(op: OperationStep, activeColumns: string[]): ValidationIssue | null {
    if (!op.column || !activeColumns.includes(op.column)) {
      return {
        code: 'INVALID_COLUMN_REFERENCE',
        message: `Column '${op.column ?? ''}' does not exist or was deleted in an earlier step.`,
        column: op.column,
      };
    }

    if (op.keep !== undefined && op.keep !== 'first' && op.keep !== 'last') {
      return {
        code: 'INVALID_PARAMETER',
        message: `fuzzy_deduplicate 'keep' must be 'first' or 'last'.`,
        column: op.column,
      };
    }

    if (op.threshold !== undefined) {
      const t = Number(op.threshold);
      if (!Number.isFinite(t) || t <= 0 || t > 1) {
        return {
          code: 'INVALID_PARAMETER',
          message: `fuzzy_deduplicate 'threshold' must be a number between 0 (exclusive) and 1 (inclusive).`,
          column: op.column,
        };
      }
    }

    return null;
  }

  execute(
    op: OperationStep,
    activeColumns: string[],
    rows: Record<string, string>[],
  ): OperationExecutionResult {
    const column = op.column!;
    const keep = op.keep ?? 'first';
    const threshold =
      op.threshold !== undefined
        ? Number(op.threshold)
        : DEFAULT_SIMILARITY_THRESHOLD;

    const ordered = keep === 'last' ? [...rows].reverse() : rows;
    const keptValues: string[] = [];
    const keptRows: Record<string, string>[] = [];

    for (const row of ordered) {
      const val = (row[column] ?? '').trim().toLowerCase();
      const isDuplicate = keptValues.some(
        (existing) => this.similarity(existing, val) >= threshold,
      );
      if (!isDuplicate) {
        keptValues.push(val);
        keptRows.push({ ...row });
      }
    }

    const finalRows = keep === 'last' ? keptRows.reverse() : keptRows;

    return {
      columns: [...activeColumns],
      rows: finalRows,
      excludedRows: rows.length - finalRows.length,
      modifiedValues: 0,
    };
  }

  private similarity(a: string, b: string): number {
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    const dist = this.levenshtein(a, b);
    return 1 - dist / maxLen;
  }

  private levenshtein(a: string, b: string): number {
    const m = a.length;
    const n = b.length;
    const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);

    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const temp = dp[j];
        if (a[i - 1] === b[j - 1]) {
          dp[j] = prev;
        } else {
          dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
        }
        prev = temp;
      }
    }

    return dp[n];
  }
}
