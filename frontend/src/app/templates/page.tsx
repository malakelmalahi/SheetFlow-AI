'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Columns,
  Play,
  RefreshCw,
  Upload,
  X,
} from 'lucide-react';
import { useSheetFlow } from '@/context/SheetFlowContext';
import { TemplateRecord } from '@/lib/types';

export default function TemplatesLibraryPage() {
  const router = useRouter();
  const {
    locale,
    t,
    session,
    templates,
    isLoadingTemplates,
    applyingTemplateId,
    templateError,
    templateSuccess,
    mappingState,
    setMappingState,
    refreshTemplates,
    handleApplyTemplate,
  } = useSheetFlow();

  const [columnMappings, setColumnMappings] = useState<Record<string, string>>(
    {},
  );
  const closeMappingBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mappingState) return;
    const initial: Record<string, string> = {};
    for (const missing of mappingState.missingColumns) {
      initial[missing] = mappingState.availableColumns[0] || '';
    }
    setColumnMappings(initial);
    closeMappingBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMappingState(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mappingState, setMappingState]);

  const onApplyClick = async (template: TemplateRecord) => {
    const ok = await handleApplyTemplate(template);
    if (ok) {
      router.push('/workspace');
    }
  };

  const onConfirmMapping = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mappingState) return;
    const ok = await handleApplyTemplate(mappingState.template, columnMappings);
    if (ok) {
      router.push('/workspace');
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Header Strip */}
      <div className="instrument-surface mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-cobalt-border bg-cobalt-soft text-cobalt">
            <BookMarked className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-bold text-ink sm:text-lg">
              {t.templates.title}
            </h1>
            <p className="mt-0.5 text-xs text-ink-muted">
              {t.templates.subtitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {session ? (
            <span className="rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft px-3 py-2 font-mono text-xs font-semibold text-emeraldSignal">
              {session.fileName} ({session.rowCount})
            </span>
          ) : (
            <Link
              href="/"
              className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{t.workspaceEmpty.goUploadBtn}</span>
            </Link>
          )}

          <button
            type="button"
            disabled={isLoadingTemplates}
            onClick={refreshTemplates}
            className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-subtle disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingTemplates ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{t.templates.refreshBtn}</span>
          </button>
        </div>
      </div>

      {templateError && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{templateError}</span>
        </div>
      )}

      {templateSuccess && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft px-4 py-3 text-xs font-medium text-emeraldSignal"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{templateSuccess}</span>
        </div>
      )}

      {/* Recipes Grid */}
      {templates.length === 0 ? (
        <div className="instrument-surface rounded-xl border-dashed p-12 text-center">
          <p className="text-sm font-medium text-ink-muted">
            {t.templates.emptyList}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((tpl) => (
            <article
              key={tpl.id}
              className="motion-panel-enter instrument-surface flex flex-col justify-between rounded-xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-sm font-bold text-ink">{tpl.name}</h2>
                  <span className="shrink-0 rounded border border-emeraldSignal-border bg-emeraldSignal-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-emeraldSignal">
                    0 AI
                  </span>
                </div>

                <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-ink-muted tabular-nums">
                  <span>
                    {tpl.operations_json.length} {t.templates.stepsCount}
                  </span>
                  <span>•</span>
                  <span>
                    {new Date(tpl.created_at).toLocaleDateString(
                      locale === 'ar' ? 'ar-EG' : 'en-US',
                    )}
                  </span>
                </div>

                {/* Required Columns */}
                {tpl.required_columns_json.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-1.5 text-[11px] font-semibold text-ink-secondary">
                      {t.templates.requiredCols}:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {tpl.required_columns_json.map((col) => {
                        const isPresent = session
                          ? session.columns.some((c) => c.name === col)
                          : true;
                        return (
                          <span
                            key={col}
                            className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                              isPresent
                                ? 'border-line bg-canvas text-ink-secondary'
                                : 'border-amber-300 bg-amber-50 text-amber-900'
                            }`}
                          >
                            {col}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Steps Preview */}
                <ol className="mt-4 space-y-1 border-t border-line pt-3">
                  {tpl.operations_json.slice(0, 4).map((op, idx) => (
                    <li
                      key={`${tpl.id}-step-${idx}`}
                      className="flex items-center gap-2 text-xs text-ink-secondary"
                    >
                      <span className="font-mono text-[10px] font-bold text-ink-muted tabular-nums">
                        {idx + 1}.
                      </span>
                      <span className="font-medium">
                        {t.editor.operations[op.type] || op.type}
                      </span>
                      {op.column && (
                        <span className="font-mono text-[11px] text-ink-muted">
                          ({op.column})
                        </span>
                      )}
                    </li>
                  ))}
                  {tpl.operations_json.length > 4 && (
                    <li className="font-mono text-[11px] text-ink-muted">
                      +{tpl.operations_json.length - 4} more
                    </li>
                  )}
                </ol>
              </div>

              <div className="mt-5 border-t border-line pt-4">
                <button
                  type="button"
                  disabled={!session || applyingTemplateId === tpl.id}
                  onClick={() => onApplyClick(tpl)}
                  className="instrument-btn inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {applyingTemplateId === tpl.id
                      ? t.templates.applyingBtn
                      : t.templates.applyBtn}
                  </span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Session-Only Column Mapping Modal (409 COLUMN_MAPPING_REQUIRED) */}
      {mappingState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="column-mapping-modal-title"
          className="motion-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMappingState(null);
          }}
        >
          <form
            onSubmit={onConfirmMapping}
            className="motion-modal-enter w-full max-w-lg rounded-xl border border-line bg-surface p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-amber-300 bg-amber-50 text-amber-700">
                  <Columns className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="column-mapping-modal-title"
                    className="text-sm font-bold text-ink"
                  >
                    {t.templates.mappingModalTitle}
                  </h3>
                  <p className="mt-1 text-xs text-ink-muted">
                    {t.templates.mappingModalDesc}
                  </p>
                </div>
              </div>
              <button
                ref={closeMappingBtnRef}
                type="button"
                onClick={() => setMappingState(null)}
                aria-label={t.templates.cancelBtn}
                className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {mappingState.missingColumns.map((missingCol) => (
                <div
                  key={missingCol}
                  className="grid items-center gap-2 rounded-lg border border-line bg-canvas p-3 sm:grid-cols-2"
                >
                  <div>
                    <span className="block text-[11px] font-medium text-ink-muted">
                      {t.templates.missingColumnLabel}
                    </span>
                    <span className="font-mono text-xs font-bold text-ink">
                      {missingCol}
                    </span>
                  </div>
                  <select
                    aria-label={`${t.templates.missingColumnLabel}: ${missingCol}`}
                    value={columnMappings[missingCol] || ''}
                    onChange={(e) =>
                      setColumnMappings((prev) => ({
                        ...prev,
                        [missingCol]: e.target.value,
                      }))
                    }
                    className="min-h-[44px] w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                  >
                    <option value="" disabled>
                      {t.templates.selectReplacementPlaceholder}
                    </option>
                    {mappingState.availableColumns.map((avail) => (
                      <option key={avail} value={avail}>
                        {avail}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMappingState(null)}
                className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-subtle"
              >
                {t.templates.cancelBtn}
              </button>
              <button
                type="submit"
                className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover"
              >
                {t.templates.applyWithMappingBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
