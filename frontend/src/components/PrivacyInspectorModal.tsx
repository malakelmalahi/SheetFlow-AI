'use client';

import { useEffect, useRef } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { useSheetFlow } from '@/context/SheetFlowContext';

export function PrivacyInspectorModal() {
  const {
    t,
    locale,
    session,
    instruction,
    showPrivacyInspector,
    setShowPrivacyInspector,
  } = useSheetFlow();

  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!showPrivacyInspector) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowPrivacyInspector(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showPrivacyInspector, setShowPrivacyInspector]);

  if (!showPrivacyInspector) return null;

  const geminiPayload = session
    ? {
        instruction:
          instruction.trim() ||
          (locale === 'ar'
            ? '<أمر المستخدم بالعربية أو الإنجليزية>'
            : '<User natural language instruction>'),
        columns: session.columns.map((c) => ({
          name: c.name,
          inferredType: c.inferredType,
        })),
      }
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-inspector-title"
      className="motion-backdrop-enter fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) setShowPrivacyInspector(false);
      }}
    >
      <div className="motion-modal-enter w-full max-w-2xl rounded-xl border border-line bg-surface p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft text-emeraldSignal">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="privacy-inspector-title"
                className="text-base font-bold text-ink"
              >
                {t.privacyModal.title}
              </h2>
              <p className="mt-1 text-xs text-ink-muted">
                {t.privacyModal.subtitle}
              </p>
            </div>
          </div>

          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setShowPrivacyInspector(false)}
            aria-label={t.privacyModal.closeBtn}
            className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line text-ink-secondary hover:bg-subtle"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft p-3">
            <div className="text-[11px] font-medium text-emeraldSignal">
              {t.privacyModal.rowsSentLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-emeraldSignal">
              0
              {session ? (
                <span className="mx-2 text-xs font-normal text-ink-secondary">
                  / {session.rowCount}
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-lg border border-line bg-canvas p-3">
            <div className="text-[11px] font-medium text-ink-muted">
              {t.privacyModal.columnsSentLabel}
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-ink">
              {session ? session.columns.length : 0}
            </div>
          </div>
        </div>

        {/* Exact JSON Payload */}
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-ink-secondary">
            <span>{t.privacyModal.payloadLabel}</span>
            <span className="font-mono text-[11px] text-emeraldSignal">
              POST /api/sessions/:id/interpret
            </span>
          </div>

          {geminiPayload ? (
            <pre
              dir="ltr"
              className="max-h-60 overflow-auto rounded-lg border border-slate-800 bg-slate-950 p-4 text-left font-mono text-xs leading-relaxed text-emerald-300"
            >
              {JSON.stringify(geminiPayload, null, 2)}
            </pre>
          ) : (
            <div className="rounded-lg border border-dashed border-line-strong bg-canvas p-6 text-center text-xs text-ink-muted">
              {t.privacyModal.noSessionNotice}
            </div>
          )}
        </div>

        {/* Local Vault Guarantee */}
        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-line bg-canvas p-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-secondary" aria-hidden="true" />
          <div className="text-xs">
            <p className="font-semibold text-ink">
              {t.privacyModal.localVaultLabel}
            </p>
            <p className="mt-0.5 text-ink-muted">
              {t.privacyModal.localVaultDesc}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setShowPrivacyInspector(false)}
            className="instrument-btn inline-flex min-h-[44px] items-center justify-center rounded-lg bg-ink px-5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            {t.privacyModal.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
