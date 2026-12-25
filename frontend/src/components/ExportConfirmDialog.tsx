'use client';

import { AlertTriangle, Download, X } from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface ExportConfirmDialogProps {
  t: Translations;
  canExport: boolean;
  isExporting: boolean;
  hasPlanError: boolean;
  showConfirmEmpty: boolean;
  onExportClick: () => void;
  onConfirmEmptyExport: () => void;
  onCancelEmptyExport: () => void;
}

export function ExportConfirmDialog({
  t,
  canExport,
  isExporting,
  hasPlanError,
  showConfirmEmpty,
  onExportClick,
  onConfirmEmptyExport,
  onCancelEmptyExport,
}: ExportConfirmDialogProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          {hasPlanError && (
            <p className="text-xs font-semibold text-rose-700">
              {t.exportSection.blockedHint}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={!canExport || isExporting}
          onClick={onExportClick}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          {isExporting ? t.exportSection.exportingBtn : t.exportSection.exportBtn}
        </button>
      </div>

      {showConfirmEmpty && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-empty-export-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
                <h3
                  id="confirm-empty-export-title"
                  className="text-base font-bold text-slate-900"
                >
                  {t.exportSection.confirmEmptyTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={onCancelEmptyExport}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="mt-3 text-sm text-slate-700">
              {t.exportSection.confirmEmptyBody}
            </p>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={onCancelEmptyExport}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t.exportSection.cancelBtn}
              </button>
              <button
                type="button"
                onClick={onConfirmEmptyExport}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                {t.exportSection.confirmEmptyBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
