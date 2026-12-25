'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookmarkPlus,
  Download,
  FileSpreadsheet,
  Layers,
  ListFilter,
  Play,
  Upload,
  X,
} from 'lucide-react';
import { ComparisonPreview } from '@/components/ComparisonPreview';
import { ExportConfirmDialog } from '@/components/ExportConfirmDialog';
import { InstructionPanel } from '@/components/InstructionPanel';
import { StepEditor } from '@/components/StepEditor';
import { useSheetFlow } from '@/context/SheetFlowContext';
import { ExportFormat } from '@/lib/types';

export default function WorkspaceStudioPage() {
  const router = useRouter();
  const {
    locale,
    t,
    session,
    loadingSampleKey,
    loadSampleCsv,
    instruction,
    setInstruction,
    handleInterpret,
    isInterpreting,
    clarificationQuestion,
    unsupportedMessage,
    isOutage,
    outageMessage,
    operations,
    preview,
    isRecalculating,
    planError,
    originalColumns,
    canSaveTemplate,
    canExport,
    isExporting,
    exportFormat,
    setExportFormat,
    showConfirmEmpty,
    setShowConfirmEmpty,
    handleSelectSheet,
    handleUpdateOperations,
    handleSaveTemplate,
    handleExport,
    templateError,
    templateSuccess,
  } = useSheetFlow();

  const [isStepsOpen, setIsStepsOpen] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  const activeStepsCount = operations.filter((op) => op.enabled !== false).length;

  useEffect(() => {
    if (!showSaveModal) return;
    nameInputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowSaveModal(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showSaveModal]);

  const submitSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      setNameError(
        locale === 'ar'
          ? 'يرجى إدخال اسم القالب.'
          : 'Please enter a template name.',
      );
      return;
    }
    setNameError(null);
    setIsSavingTemplate(true);
    const ok = await handleSaveTemplate(templateName.trim());
    setIsSavingTemplate(false);
    if (ok) {
      setTemplateName('');
      setShowSaveModal(false);
    }
  };

  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="instrument-surface rounded-xl p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-canvas text-ink-secondary">
            <FileSpreadsheet className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-ink">
            {t.workspaceEmpty.title}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {t.workspaceEmpty.body}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cobalt px-5 text-xs font-semibold text-white hover:bg-cobalt-hover"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{t.workspaceEmpty.goUploadBtn}</span>
            </Link>

            <button
              type="button"
              disabled={loadingSampleKey !== null}
              onClick={() => loadSampleCsv('orders-sample')}
              className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink hover:bg-subtle disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 text-cobalt" aria-hidden="true" />
              <span>
                {loadingSampleKey === 'orders-sample'
                  ? t.hero.demoLoading
                  : 'orders-sample.csv'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-3 px-4 py-4 sm:px-6">
      {/* Compact Studio Top Bar */}
      <div className="instrument-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <FileSpreadsheet
              className="h-4 w-4 text-cobalt"
              aria-hidden="true"
            />
            <span className="font-mono text-xs font-bold text-ink">
              {session.fileName}
            </span>
          </div>

          <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
            {preview ? (
              <>
                {preview.originalRowCount} → {preview.finalRowCount}{' '}
                {t.upload.rowsLabel}
              </>
            ) : (
              <>
                {session.rowCount} {t.upload.rowsLabel}
              </>
            )}
          </span>

          <span className="rounded-md border border-line bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-muted tabular-nums">
            {session.columns.length} {t.upload.columnsLabel}
          </span>

          {session.availableSheets && session.availableSheets.length > 1 && (
            <label className="inline-flex items-center gap-1.5 rounded-md border border-cobalt-border bg-cobalt-soft/60 px-2 py-1 text-[11px] font-semibold text-cobalt">
              <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.upload.sheetLabel}:</span>
              <select
                value={session.selectedSheet || session.availableSheets[0]}
                onChange={(e) => handleSelectSheet(e.target.value)}
                className="rounded border border-cobalt-border/60 bg-surface px-1.5 py-0.5 font-mono text-[11px] text-ink focus:outline-none"
              >
                {session.availableSheets.map((sheet) => (
                  <option key={sheet} value={sheet}>
                    {sheet}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Primary Actions: Steps Drawer Toggle, Save Template, Export CSV */}
        <div className="flex flex-wrap items-center gap-2">
          {planError && (
            <span className="text-xs font-semibold text-red-700">
              {t.exportSection.blockedHint}
            </span>
          )}

          <button
            type="button"
            aria-expanded={isStepsOpen}
            onClick={() => setIsStepsOpen((prev) => !prev)}
            className={`instrument-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
              isStepsOpen
                ? 'border-cobalt-border bg-cobalt-soft text-cobalt'
                : 'border-line bg-surface text-ink hover:bg-subtle'
            }`}
          >
            <ListFilter className="h-4 w-4" aria-hidden="true" />
            <span>{t.editor.stepsBtn}</span>
            {operations.length > 0 && (
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  isStepsOpen
                    ? 'bg-cobalt text-white'
                    : 'bg-subtle text-ink-secondary'
                }`}
              >
                {activeStepsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={!canSaveTemplate}
            onClick={() => setShowSaveModal(true)}
            className="instrument-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-45"
          >
            <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t.templates.saveBtn}</span>
          </button>

          <div className="inline-flex items-center rounded-lg border border-line bg-canvas p-0.5 shadow-2xs">
            {(['csv', 'xlsx', 'json'] as ExportFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setExportFormat(fmt)}
                aria-pressed={exportFormat === fmt}
                className={`rounded-md px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors ${
                  exportFormat === fmt
                    ? 'bg-surface text-ink shadow-2xs ring-1 ring-line'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={!canExport || isExporting}
            onClick={() => handleExport(false)}
            className="instrument-btn inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emeraldSignal px-3.5 text-xs font-bold text-white shadow-sm hover:bg-emeraldSignal-hover disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {isExporting
                ? t.exportSection.exportingBtn
                : t.exportSection.exportBtn}
            </span>
          </button>
        </div>
      </div>

      {/* Template save feedback toast */}
      {(templateSuccess || templateError) && (
        <div
          role={templateError ? 'alert' : 'status'}
          className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
            templateError
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emeraldSignal-border bg-emeraldSignal-soft text-emeraldSignal'
          }`}
        >
          {templateError || templateSuccess}
        </div>
      )}

      {/* Single-Line Command Bar */}
      <InstructionPanel
        locale={locale}
        t={t}
        instruction={instruction}
        onChangeInstruction={setInstruction}
        onSubmit={handleInterpret}
        isInterpreting={isInterpreting}
        clarificationQuestion={clarificationQuestion}
        unsupportedMessage={unsupportedMessage}
        isOutage={isOutage}
        outageMessage={outageMessage}
        onJumpToTemplates={() => router.push('/templates')}
      />

      {/* Data-First Canvas: Table (75%–100%) + Collapsible Pipeline Drawer */}
      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="min-w-0 flex-1 w-full">
          <ComparisonPreview
            locale={locale}
            t={t}
            originalColumns={originalColumns}
            sampleRows={session.sampleRows}
            preview={preview}
            planError={planError}
          />
        </div>

        <StepEditor
          t={t}
          isOpen={isStepsOpen}
          onClose={() => setIsStepsOpen(false)}
          operations={operations}
          stepMetrics={preview?.steps || []}
          originalRowCount={session.rowCount}
          availableColumns={
            preview?.columns && preview.columns.length > 0
              ? Array.from(new Set([...originalColumns, ...preview.columns]))
              : originalColumns
          }
          errorStepIndex={planError?.stepIndex}
          errorColumn={planError?.column}
          isRecalculating={isRecalculating}
          onUpdateOperations={handleUpdateOperations}
        />
      </div>

      {/* Zero-Row Export Confirmation Modal */}
      <ExportConfirmDialog
        t={t}
        showConfirmEmpty={showConfirmEmpty}
        onConfirmEmptyExport={() => handleExport(true)}
        onCancelEmptyExport={() => setShowConfirmEmpty(false)}
      />

      {/* Save Template Modal */}
      {showSaveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="save-template-modal-title"
          className="motion-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowSaveModal(false);
          }}
        >
          <form
            onSubmit={submitSaveTemplate}
            className="motion-modal-enter w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="save-template-modal-title"
                  className="text-sm font-bold text-ink"
                >
                  {t.templates.saveModalTitle}
                </h3>
                <p className="mt-1 text-xs text-ink-muted">
                  {t.templates.saveModalDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                aria-label={t.templates.cancelBtn}
                className="instrument-btn inline-flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="template-name-input"
                className="mb-1.5 block text-xs font-semibold text-ink-secondary"
              >
                {t.templates.templateNameLabel}
              </label>
              <input
                ref={nameInputRef}
                id="template-name-input"
                type="text"
                value={templateName}
                onChange={(e) => {
                  setTemplateName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                aria-invalid={nameError ? 'true' : undefined}
                aria-describedby={
                  nameError ? 'template-name-error' : undefined
                }
                placeholder={t.templates.templateNamePlaceholder}
                className="min-h-[44px] w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink focus:border-cobalt focus:outline-none"
              />
              {nameError && (
                <p
                  id="template-name-error"
                  className="mt-1.5 text-xs font-medium text-red-700"
                >
                  {nameError}
                </p>
              )}
              {templateError && (
                <p className="mt-1.5 text-xs font-medium text-red-700">
                  {templateError}
                </p>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveModal(false)}
                className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-subtle"
              >
                {t.templates.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={isSavingTemplate}
                className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:opacity-50"
              >
                {t.templates.confirmSaveBtn}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
