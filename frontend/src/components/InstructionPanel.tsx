'use client';

import {
  AlertTriangle,
  HelpCircle,
  LayoutTemplate,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Translations } from '@/lib/i18n';

interface InstructionPanelProps {
  t: Translations;
  instruction: string;
  onChangeInstruction: (value: string) => void;
  onSubmit: () => void;
  isInterpreting: boolean;
  clarificationQuestion: string | null;
  unsupportedMessage: string | null;
  isOutage: boolean;
  outageMessage: string | null;
  onJumpToTemplates: () => void;
}

export function InstructionPanel({
  t,
  instruction,
  onChangeInstruction,
  onSubmit,
  isInterpreting,
  clarificationQuestion,
  unsupportedMessage,
  isOutage,
  outageMessage,
  onJumpToTemplates,
}: InstructionPanelProps) {
  return (
    <section
      aria-labelledby="instruction-section-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2
        id="instruction-section-title"
        className="text-base font-bold text-slate-900"
      >
        {t.instruction.title}
      </h2>
      <p className="mt-0.5 text-sm text-slate-600">{t.instruction.subtitle}</p>

      <div className="mt-4">
        <textarea
          rows={3}
          value={instruction}
          onChange={(e) => onChangeInstruction(e.target.value)}
          placeholder={t.instruction.placeholder}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isInterpreting || !instruction.trim()}
            onClick={onSubmit}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            {isInterpreting
              ? t.instruction.generatingBtn
              : t.instruction.generateBtn}
          </button>

          <span className="text-xs text-slate-500">{t.instruction.orDivider}</span>
        </div>
      </div>

      {/* Clarification Card */}
      {clarificationQuestion && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="font-bold">{t.instruction.clarificationTitle}</p>
            <p className="mt-1">{clarificationQuestion}</p>
            <p className="mt-1.5 text-xs text-amber-800">
              {t.instruction.clarificationHint}
            </p>
          </div>
        </div>
      )}

      {/* Unsupported Operation Banner */}
      {unsupportedMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-950"
        >
          <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-bold">{t.instruction.unsupportedTitle}</p>
            <p className="mt-1">{unsupportedMessage}</p>
          </div>
        </div>
      )}

      {/* LLM Outage Fallback (503 LLM_UNAVAILABLE) */}
      {isOutage && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-bold">{t.instruction.outageTitle}</p>
              <p className="mt-1">{outageMessage || t.instruction.outageBody}</p>
              <p className="mt-1 text-xs text-amber-800">
                {t.instruction.outageBody}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isInterpreting || !instruction.trim()}
                  onClick={onSubmit}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.instruction.retryBtn}
                </button>
                <button
                  type="button"
                  onClick={onJumpToTemplates}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.instruction.useTemplateBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
