'use client';

import { useState } from 'react';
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
  preview: PreviewResult | null;
  planError: SheetFlowApiErrorPayload | null;
}

type ViewMode = 'side_by_side' | 'before' | 'after';

function DataTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: Record<string, string>[];
}) {
  if (headers.length === 0) {
    return null;
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="min-w-full divide-y divide-slate-200 text-xs">
        <thead className="bg-slate-50">
          <tr>
            {headers.map((col) => (
              <th
                key={col}
                scope="col"
                className="whitespace-nowrap px-3 py-2 text-start font-semibold text-slate-700"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row, idx) => (
            <tr key={idx} className="hover:bg-slate-50/70">
              {headers.map((col) => (
                <td
                  key={col}
                  className="whitespace-nowrap px-3 py-2 text-slate-700"
                >
                  {row[col] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ComparisonPreview({
  locale,
  t,
  originalColumns,
  preview,
  planError,
}: ComparisonPreviewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('side_by_side');

  return (
    <section
      aria-labelledby="preview-section-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="preview-section-title"
            className="text-base font-bold text-slate-900"
          >
            {t.preview.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">{t.preview.subtitle}</p>
        </div>

        {preview && !planError && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setViewMode('side_by_side')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                  viewMode === 'side_by_side'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.preview.sideBySide}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('before')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                  viewMode === 'before'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.preview.beforeTab}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('after')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                  viewMode === 'after'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.preview.afterTab}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Explicit Non-Color-Only Plan Error Banner */}
      {planError && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div className="space-y-1.5">
              <p className="font-bold">{t.preview.errorBannerTitle}</p>
              <p className="font-medium">{formatApiError(planError, locale)}</p>
              {planError.offendingValues && planError.offendingValues.length > 0 && (
                <div className="mt-2 rounded-lg border border-rose-200 bg-white p-2.5 text-xs">
                  <p className="font-semibold text-rose-900">
                    {t.preview.offendingValuesLabel}:
                  </p>
                  <ul className="mt-1 list-inside list-disc space-y-0.5 text-rose-800">
                    {planError.offendingValues.slice(0, 5).map((item, i) => (
                      <li key={i}>
                        {t.preview.rowPrefix} {item.rowIndex + 1}: &quot;{item.value}&quot;
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Zero-Rows Filtered Warning */}
      {preview && !planError && preview.allRowsFilteredWarning && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-bold">{t.preview.emptyResultTitle}</p>
            <p className="text-xs text-amber-800">{t.preview.emptyResultBody}</p>
          </div>
        </div>
      )}

      {/* Comparison Tables */}
      {!preview && !planError && (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t.preview.noPreviewYet}
        </div>
      )}

      {preview && !planError && (
        <div className="mt-4 space-y-4">
          {/* Summary Counts */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700">
            <div className="flex flex-wrap items-center gap-4">
              <span>
                {t.preview.originalRows}:{' '}
                <strong className="text-slate-900">
                  {preview.originalRowCount}
                </strong>
              </span>
              <span>→</span>
              <span>
                {t.preview.finalRows}:{' '}
                <strong className="text-indigo-700">
                  {preview.finalRowCount}
                </strong>
              </span>
            </div>
            <span className="text-slate-500">{t.preview.showingSample}</span>
          </div>

          <div
            className={
              viewMode === 'side_by_side'
                ? 'grid gap-4 lg:grid-cols-2'
                : 'grid gap-4'
            }
          >
            {(viewMode === 'side_by_side' || viewMode === 'before') && (
              <div className="min-w-0 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  {t.preview.beforeTab}
                </h3>
                <DataTable
                  headers={originalColumns}
                  rows={preview.beforeSample}
                />
              </div>
            )}

            {(viewMode === 'side_by_side' || viewMode === 'after') && (
              <div className="min-w-0 space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-indigo-700">
                  {t.preview.afterTab}
                </h3>
                <DataTable
                  headers={preview.columns}
                  rows={preview.afterSample}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
