'use client';

import { useEffect, useRef } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface ExportConfirmDialogProps {
  t: Translations;
  showConfirmEmpty: boolean;
  onConfirmEmptyExport: () => void;
  onCancelEmptyExport: () => void;
}

export function ExportConfirmDialog({
  t,
  showConfirmEmpty,
  onConfirmEmptyExport,
  onCancelEmptyExport,
}: ExportConfirmDialogProps) {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showConfirmEmpty) return;
    cancelBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancelEmptyExport();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showConfirmEmpty, onCancelEmptyExport]);

  if (!showConfirmEmpty) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-empty-export-title"
      className="motion-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancelEmptyExport();
      }}
    >
      <div className="motion-modal-enter w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle
              className="h-5 w-5 text-amber-700"
              aria-hidden="true"
            />
            <h3
              id="confirm-empty-export-title"
              className="text-sm font-bold text-ink"
            >
              {t.exportSection.confirmEmptyTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancelEmptyExport}
            aria-label={t.exportSection.cancelBtn}
            className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
          {t.exportSection.confirmEmptyBody}
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancelEmptyExport}
            className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface px-4 text-xs font-semibold text-ink-secondary hover:bg-subtle"
          >
            {t.exportSection.cancelBtn}
          </button>
          <button
            type="button"
            onClick={onConfirmEmptyExport}
            className="instrument-btn inline-flex min-h-[44px] items-center rounded-lg bg-amber-700 px-4 text-xs font-semibold text-white hover:bg-amber-800"
          >
            {t.exportSection.confirmEmptyBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
