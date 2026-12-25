'use client';

import { useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, Columns2, Table2 } from 'lucide-react';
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

type ViewMode = 'side_by_side' | 'before' | 'after';

function DataTable({
  headers,
  rows,
  modifiedCells,
  excludedRowIndices,
  emptyLabel,
}: {
  headers: string[];
  rows: Record<string, string>[];
  modifiedCells?: Set<string>;
  excludedRowIndices?: Set<number>;
  emptyLabel?: string;
}) {
  if (headers.length === 0) return null;

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="CSV preview table"
      className="overflow-x-auto rounded-lg border border-line bg-surface"
    >
      <table className="min-w-full divide-y divide-line text-xs">
        <thead className="bg-canvas">
          <tr>
            <th
              scope="col"
              className="w-10 whitespace-nowrap px-2.5 py-2.5 text-center font-mono text-[10px] font-semibold text-ink-muted"
            >
              #
            </th>
            {headers.map((col) => (
              <th
                key={col}
                scope="col"
                className="whitespace-nowrap px-3 py-2.5 text-start font-mono text-[11px] font-semibold text-ink-secondary"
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
                className="px-4 py-8 text-center text-xs text-ink-muted"
              >
                {emptyLabel || '0 rows'}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => {
              const isExcluded = excludedRowIndices?.has(idx);
              return (
                <tr
                  key={idx}
                  className={
                    isExcluded
                      ? 'bg-red-50/70 text-red-900/75 line-through decoration-red-400/70'
                      : 'hover:bg-canvas/70'
                  }
                >
                  <td className="whitespace-nowrap px-2.5 py-2 text-center font-mono text-[10px] text-ink-muted tabular-nums">
                    {idx + 1}
                  </td>
                  {headers.map((col) => {
                    const cellKey = `${idx}:${col}`;
                    const isModified = modifiedCells?.has(cellKey);
                    return (
                      <td
                        key={col}
                        className={`whitespace-nowrap px-3 py-2 font-mono text-[12px] ${
                          isModified
                            ? 'bg-emeraldSignal-soft font-semibold text-emeraldSignal'
                            : 'text-ink'
                        }`}
                      >
                        {row[col] ?? ''}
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
  const [viewMode, setViewMode] = useState<ViewMode>('side_by_side');

  // Identify modified cells (e.g. trimmed whitespace) & excluded rows in sample
  const { modifiedAfterCells, excludedBeforeRows } = useMemo(() => {
    const modCells = new Set<string>();
    const exclRows = new Set<number>();
    if (!preview) {
      return { modifiedAfterCells: modCells, excludedBeforeRows: exclRows };
    }

    const before = preview.beforeSample;
    const after = preview.afterSample;
    const primaryKey = originalColumns[0];

    if (primaryKey && before.length > 0) {
      const afterKeys = new Set(after.map((r) => r[primaryKey]));
      before.forEach((row, idx) => {
        if (!afterKeys.has(row[primaryKey])) {
          exclRows.add(idx);
        }
      });
    }

    // Highlight cells in afterSample that differ by whitespace/normalization from matching beforeSample row
    after.forEach((afterRow, aIdx) => {
      const matchBefore = primaryKey
        ? before.find((b) => b[primaryKey] === afterRow[primaryKey])
        : before[aIdx];
      if (!matchBefore) return;
      preview.columns.forEach((col) => {
        const bVal = matchBefore[col];
        const aVal = afterRow[col];
        if (bVal !== undefined && aVal !== undefined && bVal !== aVal) {
          modCells.add(`${aIdx}:${col}`);
        }
      });
    });

    return { modifiedAfterCells: modCells, excludedBeforeRows: exclRows };
  }, [originalColumns, preview]);

  return (
    <section
      aria-labelledby="preview-section-title"
      className="instrument-surface rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="preview-section-title" className="text-sm font-bold text-ink">
            {t.preview.title}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">{t.preview.subtitle}</p>
        </div>

        {preview && !planError && (
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label={t.preview.title}
              className="inline-flex rounded-lg border border-line bg-canvas p-1 text-xs font-semibold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'side_by_side'}
                onClick={() => setViewMode('side_by_side')}
                className={`instrument-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 ${
                  viewMode === 'side_by_side'
                    ? 'bg-surface text-cobalt shadow-sm border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.sideBySide}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'before'}
                onClick={() => setViewMode('before')}
                className={`instrument-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 ${
                  viewMode === 'before'
                    ? 'bg-surface text-cobalt shadow-sm border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.beforeTab}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'after'}
                onClick={() => setViewMode('after')}
                className={`instrument-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 ${
                  viewMode === 'after'
                    ? 'bg-surface text-cobalt shadow-sm border border-line'
                    : 'text-ink-secondary hover:text-ink border border-transparent'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.preview.afterTab}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Explicit Plan Validation Error Banner (AT-04) */}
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

      {/* Preview Data Tables or Initial Sample */}
      {!preview && !planError ? (
        <div className="mt-4 space-y-3">
          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>{t.upload.sampleTitle}</span>
            <span className="font-mono text-[11px]">
              {t.preview.showingSample}
            </span>
          </div>
          <DataTable headers={originalColumns} rows={sampleRows} />
          <p className="text-center text-xs text-ink-muted">
            {t.preview.noPreviewYet}
          </p>
        </div>
      ) : preview && !planError ? (
        <div className="mt-4 space-y-4">
          {/* Summary Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-canvas px-3.5 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-ink-secondary">
                {t.preview.originalRows}:{' '}
                <strong className="font-mono tabular-nums text-ink">
                  {preview.originalRowCount}
                </strong>
              </span>
              <span className="text-ink-muted">→</span>
              <span className="text-ink-secondary">
                {t.preview.finalRows}:{' '}
                <strong className="font-mono tabular-nums text-emeraldSignal">
                  {preview.finalRowCount}
                </strong>
              </span>
            </div>
            <span className="font-mono text-[11px] text-ink-muted">
              {t.preview.showingSample}
            </span>
          </div>

          {viewMode === 'side_by_side' && (
            <div key="side_by_side" className="motion-tab-swap grid gap-4 xl:grid-cols-2">
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-ink-secondary">
                  <span>{t.preview.beforeTab}</span>
                  {excludedBeforeRows.size > 0 && (
                    <span className="font-mono text-[11px] text-red-700 tabular-nums">
                      -{excludedBeforeRows.size} {t.editor.excludedRows}
                    </span>
                  )}
                </div>
                <DataTable
                  headers={originalColumns}
                  rows={preview.beforeSample}
                  excludedRowIndices={excludedBeforeRows}
                />
              </div>
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-bold text-emeraldSignal">
                  <span>{t.preview.afterTab}</span>
                  {modifiedAfterCells.size > 0 && (
                    <span className="font-mono text-[11px] text-emeraldSignal tabular-nums">
                      ~{modifiedAfterCells.size} {t.editor.modifiedValues}
                    </span>
                  )}
                </div>
                <DataTable
                  headers={preview.columns}
                  rows={preview.afterSample}
                  modifiedCells={modifiedAfterCells}
                />
              </div>
            </div>
          )}

          {viewMode === 'before' && (
            <div key="before" className="motion-tab-swap">
              <DataTable
                headers={originalColumns}
                rows={preview.beforeSample}
                excludedRowIndices={excludedBeforeRows}
              />
            </div>
          )}

          {viewMode === 'after' && (
            <div key="after" className="motion-tab-swap">
              <DataTable
                headers={preview.columns}
                rows={preview.afterSample}
                modifiedCells={modifiedAfterCells}
              />
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
