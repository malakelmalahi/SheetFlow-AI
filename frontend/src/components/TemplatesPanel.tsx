'use client';

import { useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  CheckCircle2,
  LayoutTemplate,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { Translations } from '@/lib/i18n';
import { OperationStep, TemplateRecord } from '@/lib/types';

interface TemplatesPanelProps {
  t: Translations;
  templates: TemplateRecord[];
  isLoadingTemplates: boolean;
  canSaveTemplate: boolean;
  activeOperations: OperationStep[];
  availableColumns: string[];
  applyingTemplateId: string | null;
  mappingState: {
    template: TemplateRecord;
    missingColumns: string[];
    availableColumns: string[];
  } | null;
  templateError: string | null;
  templateSuccess: string | null;
  onRefreshTemplates: () => void;
  onSaveTemplate: (name: string) => Promise<boolean>;
  onApplyTemplate: (
    template: TemplateRecord,
    columnMapping?: Record<string, string>,
  ) => void;
  onCancelMapping: () => void;
}

export function TemplatesPanel({
  t,
  templates,
  isLoadingTemplates,
  canSaveTemplate,
  activeOperations,
  applyingTemplateId,
  mappingState,
  templateError,
  templateSuccess,
  onRefreshTemplates,
  onSaveTemplate,
  onApplyTemplate,
  onCancelMapping,
}: TemplatesPanelProps) {
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) return;
    setIsSaving(true);
    const ok = await onSaveTemplate(templateName.trim());
    setIsSaving(false);
    if (ok) {
      setTemplateName('');
      setShowSaveModal(false);
    }
  };

  const handleApplyMappingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mappingState) return;
    onApplyTemplate(mappingState.template, columnMapping);
  };

  return (
    <section
      id="templates-panel"
      aria-labelledby="templates-section-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <LayoutTemplate className="mt-0.5 h-5 w-5 text-indigo-600" aria-hidden="true" />
          <div>
            <h2
              id="templates-section-title"
              className="text-base font-bold text-slate-900"
            >
              {t.templates.title}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.templates.subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshTemplates}
            disabled={isLoadingTemplates}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isLoadingTemplates ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {t.templates.refreshBtn}
          </button>

          <button
            type="button"
            disabled={!canSaveTemplate}
            onClick={() => setShowSaveModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
            {t.templates.saveBtn}
          </button>
        </div>
      </div>

      {templateError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{templateError}</span>
        </div>
      )}

      {templateSuccess && (
        <div
          role="status"
          className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{templateSuccess}</span>
        </div>
      )}

      {templates.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-500">
          {t.templates.emptyList}
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {templates.map((tpl) => {
            const isApplying = applyingTemplateId === tpl.id;
            return (
              <li
                key={tpl.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {tpl.name}
                    </h3>
                    <span className="shrink-0 rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {tpl.operations_json.length} {t.templates.stepsCount}
                    </span>
                  </div>
                  {tpl.required_columns_json.length > 0 && (
                    <p className="mt-1.5 text-xs text-slate-600">
                      {t.templates.requiredCols}:{' '}
                      <span className="font-medium text-slate-800">
                        {tpl.required_columns_json.join(', ')}
                      </span>
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isApplying}
                  onClick={() => {
                    setColumnMapping({});
                    onApplyTemplate(tpl);
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-indigo-300 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-50 disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  {isApplying ? t.templates.applyingBtn : t.templates.applyBtn}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* Save Template Modal */}
      {showSaveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-template-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <h3
                id="save-template-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {t.templates.saveModalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {t.templates.saveModalDesc}
            </p>

            <form onSubmit={handleSaveSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  {t.templates.templateNameLabel}
                </label>
                <input
                  type="text"
                  required
                  maxLength={255}
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder={t.templates.templateNamePlaceholder}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <p className="font-semibold">
                  {activeOperations.filter((op) => op.enabled !== false).length}{' '}
                  {t.templates.stepsCount}
                </p>
                <ul className="mt-1 list-inside list-disc space-y-0.5 text-slate-600">
                  {activeOperations
                    .filter((op) => op.enabled !== false)
                    .map((op, i) => (
                      <li key={i}>
                        {t.editor.operations[op.type] || op.type}
                        {op.column ? ` (${op.column})` : ''}
                      </li>
                    ))}
                </ul>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.templates.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !templateName.trim()}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {t.templates.confirmSaveBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session-Only Column Mapping Modal */}
      {mappingState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mapping-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <h3
                id="mapping-modal-title"
                className="text-base font-bold text-slate-900"
              >
                {t.templates.mappingModalTitle}
              </h3>
              <button
                type="button"
                onClick={onCancelMapping}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              {t.templates.mappingModalDesc}
            </p>

            <form onSubmit={handleApplyMappingSubmit} className="mt-4 space-y-3">
              {mappingState.missingColumns.map((missingCol) => (
                <div
                  key={missingCol}
                  className="grid items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2"
                >
                  <div>
                    <span className="block text-[11px] font-medium text-slate-500">
                      {t.templates.missingColumnLabel}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {missingCol}
                    </span>
                  </div>
                  <div>
                    <select
                      required
                      value={columnMapping[missingCol] || ''}
                      onChange={(e) =>
                        setColumnMapping((prev) => ({
                          ...prev,
                          [missingCol]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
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
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onCancelMapping}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t.templates.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {t.templates.applyWithMappingBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
