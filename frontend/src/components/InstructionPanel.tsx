'use client';

import {
  AlertTriangle,
  BookMarked,
  HelpCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { Translations } from '@/lib/i18n';
import { Locale } from '@/lib/types';

interface InstructionPanelProps {
  locale: Locale;
  t: Translations;
  instruction: string;
  onChangeInstruction: (value: string) => void;
  onSubmit: (overrideInstruction?: string) => void;
  isInterpreting: boolean;
  clarificationQuestion: string | null;
  unsupportedMessage: string | null;
  isOutage: boolean;
  outageMessage: string | null;
  onJumpToTemplates: () => void;
}

const QUICK_PROMPTS: Record<Locale, { label: string; prompt: string }[]> = {
  ar: [
    {
      label: 'تنظيف الطلبات بالكامل',
      prompt:
        'أزل المسافات الزائدة من اسم العميل، واستبعد الطلبات الملغاة، واحذف التكرار حسب رقم الطلب مع إبقاء أول ظهور، ثم رتّب المبلغ تنازلياً.',
    },
    {
      label: 'إبقاء المكتمل فقط',
      prompt: 'أبقِ على الطلبات التي حالتها مكتمل فقط ورتّب حسب المبلغ تصاعدياً.',
    },
  ],
  en: [
    {
      label: 'Full orders cleanup',
      prompt:
        'Trim whitespace in customer_name, exclude cancelled orders, deduplicate by order_id keeping first, and sort amount descending.',
    },
    {
      label: 'Completed only + sort',
      prompt:
        'Keep rows where status equals مكتمل and sort amount ascending.',
    },
  ],
};

export function InstructionPanel({
  locale,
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
  const prompts = QUICK_PROMPTS[locale];

  return (
    <section
      aria-labelledby="instruction-section-title"
      className="instrument-surface rounded-xl p-5"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2
            id="instruction-section-title"
            className="text-sm font-bold text-ink"
          >
            {t.instruction.title}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            {t.instruction.subtitle}
          </p>
        </div>
      </div>

      {/* Quick Prompt Chips */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {prompts.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={isInterpreting}
            onClick={() => onSubmit(item.prompt)}
            className="instrument-btn inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 text-[11px] font-semibold text-ink-secondary hover:border-cobalt-border hover:bg-cobalt-soft hover:text-cobalt disabled:opacity-50"
          >
            <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      <div className="mt-3">
        <label htmlFor="instruction-textarea" className="sr-only">
          {t.instruction.title}
        </label>
        <textarea
          id="instruction-textarea"
          rows={3}
          value={instruction}
          onChange={(e) => onChangeInstruction(e.target.value)}
          placeholder={t.instruction.placeholder}
          className="w-full rounded-lg border border-line-strong bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:outline-none"
        />

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={isInterpreting || !instruction.trim()}
            onClick={() => onSubmit()}
            className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>
              {isInterpreting
                ? t.instruction.generatingBtn
                : t.instruction.generateBtn}
            </span>
          </button>

          <button
            type="button"
            onClick={onJumpToTemplates}
            className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-canvas px-3 text-xs font-semibold text-ink-secondary hover:bg-subtle hover:text-ink"
          >
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.nav.templates}</span>
          </button>
        </div>
      </div>

      {/* Clarification Card */}
      {clarificationQuestion && (
        <div
          role="status"
          className="motion-panel-enter mt-4 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <HelpCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
            aria-hidden="true"
          />
          <div>
            <p className="font-bold">{t.instruction.clarificationTitle}</p>
            <p className="mt-1 leading-relaxed">{clarificationQuestion}</p>
            <p className="mt-1.5 text-[11px] text-amber-800">
              {t.instruction.clarificationHint}
            </p>
          </div>
        </div>
      )}

      {/* Unsupported Operation Banner */}
      {unsupportedMessage && (
        <div
          role="alert"
          className="motion-panel-enter mt-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5 text-xs text-red-950"
        >
          <XCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
            aria-hidden="true"
          />
          <div>
            <p className="font-bold">{t.instruction.unsupportedTitle}</p>
            <p className="mt-1 leading-relaxed">{unsupportedMessage}</p>
          </div>
        </div>
      )}

      {/* LLM Outage Fallback (503 LLM_UNAVAILABLE) */}
      {isOutage && (
        <div
          role="alert"
          className="motion-panel-enter mt-4 rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="font-bold">{t.instruction.outageTitle}</p>
              <p className="mt-1">{outageMessage || t.instruction.outageBody}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSubmit()}
                  className="instrument-btn inline-flex min-h-[40px] items-center rounded-md border border-amber-400 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                >
                  {t.instruction.retryBtn}
                </button>
                <button
                  type="button"
                  onClick={onJumpToTemplates}
                  className="instrument-btn inline-flex min-h-[40px] items-center rounded-md bg-amber-700 px-3 text-xs font-semibold text-white hover:bg-amber-800"
                >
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
