'use client';

import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Eye,
  EyeOff,
  GitCompare,
  Pencil,
  Table2,
} from 'lucide-react';
import { formatApiError, Translations } from '@/lib/i18n';
import {
  Locale,
  PreviewResult,
  SheetFlowApiErrorPayload,
} from '@/lib/types';

interface ComparisonPreviewProps {
  locale: Locale;
  t: Translations;
  originalColumns: string[];
  sampleRows: Record<string, string>[];
  preview: PreviewResult | null;
  planError: SheetFlowApiErrorPayload | null;
}

type ViewMode = 'after' | 'diff' | 'before';

interface CellDiff {
  oldVal: string;
  newVal: string;
}

interface UnifiedRow {
  row: Record<string, string>;
  isExcluded?: boolean;
  diffs?: Record<string, CellDiff>;
}

function UnifiedDataTable({
  headers,
  rows,
  t,
  emptyLabel,
}: {
  headers: string[];
  rows: UnifiedRow[];
  t: Translations;
  emptyLabel?: string;
}) {
  if (headers.length === 0) return null;

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={t.preview.title}
      className="overflow-x-auto rounded-lg border border-line bg-surface"
    >
      <table className="min-w-full divide-y divide-line text-xs">
        <thead className="bg-canvas">
          <tr>
            <th
              scope="col"
              className="w-12 whitespace-nowrap px-3 py-2.5 text-center font-mono text-[10px] font-semibold text-ink-muted"
            >
              #
            </th>
            {headers.map((col) => (
              <th
                key={col}
                scope="col"
                className="whitespace-nowrap px-3.5 py-2.5 text-start font-mono text-[11px] font-semibold text-ink-secondary"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line/60">
          {rows.length === 0 ? (
            <tr>
              <td
                colSpan={headers.length + 1}
                className="px-4 py-10 text-center text-xs text-ink-muted"
              >
                {emptyLabel || '0 rows'}
              </td>
            </tr>
          ) : (
            rows.map((item, idx) => {
              const isExcluded = Boolean(item.isExcluded);
              return (
                <tr
                  key={idx}
                  className={
                    isExcluded
                      ? 'bg-red-50/45 text-ink-muted'
                      : 'hover:bg-canvas/70'
                  }
                >
                  <td className="whitespace-nowrap px-3 py-2 text-center font-mono text-[10px] text-ink-muted tabular-nums">
                    {isExcluded ? (
                      <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-800">
                        {t.preview.excludedBadge}
                      </span>
                    ) : (
                      idx + 1
                    )}
                  </td>
                  {headers.map((col) => {
                    const value = item.row[col] ?? '';
                    const diff = item.diffs?.[col];

                    if (diff) {
                      return (
                        <td
                          key={col}
                          title={`${diff.oldVal} → ${diff.newVal}`}
                          aria-label={`${col}: ${t.preview.modifiedBadge}, ${diff.oldVal} → ${diff.newVal}`}
                          className="whitespace-nowrap bg-emeraldSignal-soft/75 px-3.5 py-2 font-mono text-[12px] text-ink"
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <Pencil
                              className="h-3 w-3 shrink-0 text-emeraldSignal"
                              aria-hidden="true"
                            />
                            <del className="text-[11px] text-ink-muted decoration-red-400/70">
                              {diff.oldVal}
                            </del>
                            <span
                              className="text-ink-muted"
                              aria-hidden="true"
                            >
                              →
                            </span>
                            <ins className="font-semibold text-emeraldSignal no-underline">
                              {diff.newVal}
                            </ins>
                          </div>
                        </td>
                      );
                    }

                    return (
                      <td
                        key={col}
                        className={`whitespace-nowrap px-3.5 py-2 font-mono text-[12px] ${
                          isExcluded
                            ? 'text-ink-muted line-through decoration-red-300'
                            : 'text-ink'
                        }`}
                      >
                        {value}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export function ComparisonPreview({
  locale,
  t,
  originalColumns,
  sampleRows,
  preview,
  planError,
}: ComparisonPreviewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('diff');
  const [showExcluded, setShowExcluded] = useState(true);

  const { diffRows, excludedCount, modifiedCount } = useMemo(() => {
    if (!preview) {
      return {
        diffRows: [] as UnifiedRow[],
        excludedCount: 0,
        modifiedCount: 0,
      };
    }

    const before = preview.beforeSample;
    const after = preview.afterSample;
    const primaryKey = originalColumns[0];
    const hasPrimaryInAfter =
      Boolean(primaryKey) && preview.columns.includes(primaryKey);

    let modCount = 0;
    const activeUnified: UnifiedRow[] = after.map((afterRow, aIdx) => {
      const matchBefore = hasPrimaryInAfter
        ? before.find((b) => b[primaryKey] === afterRow[primaryKey])
        : before[aIdx];

      const diffs: Record<string, CellDiff> = {};
      if (matchBefore) {
        preview.columns.forEach((col) => {
          const bVal = matchBefore[col];
          const aVal = afterRow[col];
          if (bVal !== undefined && aVal !== undefined && bVal !== aVal) {
            diffs[col] = { oldVal: bVal, newVal: aVal };
            modCount += 1;
          }
        });
      }

      return {
        row: afterRow,
        diffs: Object.keys(diffs).length > 0 ? diffs : undefined,
      };
    });

    const excludedUnified: UnifiedRow[] = [];
    if (hasPrimaryInAfter && before.length > 0) {
      const afterKeys = new Set(after.map((r) => r[primaryKey]));
      before.forEach((bRow) => {
        if (!afterKeys.has(bRow[primaryKey])) {
          excludedUnified.push({
            row: bRow,
            isExcluded: true,
          });
        }
      });
    }

    return {
      diffRows: showExcluded
        ? [...activeUnified, ...excludedUnified]
        : activeUnified,
      excludedCount: excludedUnified.length,
      modifiedCount: modCount,
    };
  }, [originalColumns, preview, showExcluded]);

  const activeHeaders = useMemo(() => {
    if (!preview) return originalColumns;
    if (viewMode === 'before') return originalColumns;
    return preview.columns;
  }, [originalColumns, preview, viewMode]);

  const activeRows = useMemo((): UnifiedRow[] => {
    if (!preview) {
      return sampleRows.map((row) => ({ row }));
    }
    if (viewMode === 'before') {
      return preview.beforeSample.map((row) => ({ row }));
    }
    if (viewMode === 'after') {
      return preview.afterSample.map((row) => ({ row }));
    }
    return diffRows;
  }, [diffRows, preview, sampleRows, viewMode]);

  return (
    <section
      aria-labelledby="preview-section-title"
      className="instrument-surface rounded-xl p-4 sm:p-5"
    >
      {/* Table Header & Segmented View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="preview-section-title" className="text-sm font-bold text-ink">
            {t.preview.title}
          </h2>

          {preview && !planError && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-secondary tabular-nums">
                {t.preview.originalRows}:{' '}
                <strong className="text-ink">{preview.originalRowCount}</strong>
                {' → '}
                {t.preview.finalRows}:{' '}
                <strong className="text-emeraldSignal">
                  {preview.finalRowCount}
                </strong>
              </span>

              {viewMode === 'diff' && modifiedCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md border border-emeraldSignal-border bg-emeraldSignal-soft px-2 py-0.5 font-mono text-[11px] font-semibold text-emeraldSignal tabular-nums">
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  <span>
                    {modifiedCount} {t.preview.modifiedBadge}
                  </span>
                </span>
              )}

              {viewMode === 'diff' && excludedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowExcluded((prev) => !prev)}
                  className="instrument-btn inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-red-800 hover:bg-red-100 tabular-nums"
                >
                  {showExcluded ? (
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>
                    {showExcluded
                      ? t.preview.hideExcluded
                      : t.preview.showExcluded}{' '}
                    ({excludedCount})
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {preview && !planError && (
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
              {t.preview.showingSample}
            </span>

            {/* Segmented Control: After | Diff | Before */}
            <div
              role="tablist"
              aria-label={t.preview.title}
              className="inline-flex rounded-lg border border-line bg-canvas p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'after'}
                onClick={() => setViewMode('after')}
                className={`instrument-btn inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 ${
                  viewMode === 'after'
                    ? 'border border-line bg-surface text-cobalt shadow-sm'
                    : 'border border-transparent text-ink-secondary hover:text-ink'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.afterTab}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'diff'}
                onClick={() => setViewMode('diff')}
                className={`instrument-btn inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 ${
                  viewMode === 'diff'
                    ? 'border border-line bg-surface text-cobalt shadow-sm'
                    : 'border border-transparent text-ink-secondary hover:text-ink'
                }`}
              >
                <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.diffTab}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'before'}
                onClick={() => setViewMode('before')}
                className={`instrument-btn inline-flex min-h-[32px] items-center gap-1.5 rounded-md px-2.5 ${
                  viewMode === 'before'
                    ? 'border border-line bg-surface text-cobalt shadow-sm'
                    : 'border border-transparent text-ink-secondary hover:text-ink'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.beforeTab}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Explicit Plan Validation Error Banner */}
      {planError && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-red-50 p-4 text-xs text-red-950"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon
              className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="font-bold">{t.preview.errorBannerTitle}</p>
              <p className="mt-1 font-medium">
                {formatApiError(planError, locale)}
              </p>

              {planError.offendingValues &&
                planError.offendingValues.length > 0 && (
                  <div className="mt-3 rounded-md border border-red-200 bg-white p-3">
                    <p className="mb-2 text-[11px] font-bold text-red-800">
                      {t.preview.offendingValuesLabel}:
                    </p>
                    <ul className="space-y-1 font-mono text-[11px] text-red-900">
                      {planError.offendingValues.map((item, i) => (
                        <li key={i}>
                          {t.preview.rowPrefix} {item.rowIndex}: &quot;
                          {item.value}&quot;
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          </div>
        </div>
      )}

      {/* Zero-Row Filter Warning */}
      {preview && !planError && preview.allRowsFilteredWarning && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <p className="font-bold">{t.preview.emptyResultTitle}</p>
            <p className="mt-0.5">{t.preview.emptyResultBody}</p>
          </div>
        </div>
      )}

      {/* Unified Single-Table View */}
      {!planError && (
        <div key={preview ? viewMode : 'initial'} className="motion-tab-swap mt-3">
          <UnifiedDataTable
            headers={activeHeaders}
            rows={activeRows}
            t={t}
          />
          {!preview && (
            <p className="mt-2.5 text-center text-xs text-ink-muted">
              {t.preview.noPreviewYet}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
