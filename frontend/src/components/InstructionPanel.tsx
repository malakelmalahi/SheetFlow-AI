'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  HelpCircle,
  Play,
  Terminal,
  X,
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
    {
      label: 'توحيد العملات والتواريخ',
      prompt: 'وحّد صيغة التاريخ إلى YYYY-MM-DD ونظّف عمود السعر من رموز العملة.',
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
    {
      label: 'Normalize dates & currency',
      prompt:
        'Normalize date column to YYYY-MM-DD and clean currency symbols from price.',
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
  const [dismissedClarification, setDismissedClarification] = useState(false);
  const [dismissedUnsupported, setDismissedUnsupported] = useState(false);
  const [dismissedOutage, setDismissedOutage] = useState(false);

  useEffect(() => {
    setDismissedClarification(false);
  }, [clarificationQuestion]);

  useEffect(() => {
    setDismissedUnsupported(false);
  }, [unsupportedMessage]);

  useEffect(() => {
    setDismissedOutage(false);
  }, [isOutage, outageMessage]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isInterpreting || !instruction.trim()) return;
    onSubmit();
  };

  return (
    <section aria-label={t.instruction.title} className="space-y-2">
      {/* Single-Line Command Bar */}
      <form
        onSubmit={handleFormSubmit}
        className="instrument-surface flex flex-col gap-2 rounded-xl p-2 sm:flex-row sm:items-center"
      >
        <div className="relative flex flex-1 items-center">
          <Terminal
            className="pointer-events-none absolute start-3 h-4 w-4 text-ink-muted"
            aria-hidden="true"
          />
          <label htmlFor="command-bar-input" className="sr-only">
            {t.instruction.title}
          </label>
          <input
            id="command-bar-input"
            type="text"
            value={instruction}
            onChange={(e) => onChangeInstruction(e.target.value)}
            placeholder={t.instruction.placeholder}
            className="min-h-[42px] w-full rounded-lg border border-transparent bg-canvas/70 pe-3 ps-9 text-sm text-ink placeholder:text-ink-muted focus:border-cobalt focus:bg-surface focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-1.5">
          {/* Inline Quick-Suggestion Chips */}
          <div className="hidden items-center gap-1 xl:flex">
            {prompts.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isInterpreting}
                onClick={() => onSubmit(item.prompt)}
                className="instrument-btn inline-flex min-h-[34px] items-center rounded-md border border-line bg-canvas px-2.5 text-[11px] font-medium text-ink-secondary hover:border-cobalt-border hover:bg-cobalt-soft hover:text-cobalt disabled:opacity-50"
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={isInterpreting || !instruction.trim()}
            className="instrument-btn inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isInterpreting
                ? t.instruction.runningBtn
                : t.instruction.runBtn}
            </span>
          </button>
        </div>
      </form>

      {/* Mobile/Tablet Quick Chips */}
      <div className="flex flex-wrap items-center gap-1.5 xl:hidden">
        {prompts.map((item) => (
          <button
            key={item.label}
            type="button"
            disabled={isInterpreting}
            onClick={() => onSubmit(item.prompt)}
            className="instrument-btn inline-flex min-h-[32px] items-center rounded-md border border-line bg-surface px-2.5 text-[11px] font-medium text-ink-secondary hover:border-cobalt-border hover:bg-cobalt-soft hover:text-cobalt disabled:opacity-50"
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Compact Dismissible Inline Clarification Bar */}
      {clarificationQuestion && !dismissedClarification && (
        <div
          role="status"
          className="motion-panel-enter flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2 min-w-0">
            <HelpCircle
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <p className="truncate sm:whitespace-normal">
              <strong className="font-semibold">
                {t.instruction.clarificationTitle}:
              </strong>{' '}
              {clarificationQuestion}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissedClarification(true)}
            aria-label={t.instruction.dismissBtn}
            className="instrument-btn inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-amber-800 hover:bg-amber-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Compact Dismissible Inline Unsupported Bar */}
      {unsupportedMessage && !dismissedUnsupported && (
        <div
          role="alert"
          className="motion-panel-enter flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-950"
        >
          <div className="flex items-center gap-2 min-w-0">
            <XCircle
              className="h-4 w-4 shrink-0 text-red-700"
              aria-hidden="true"
            />
            <p className="truncate sm:whitespace-normal">
              <strong className="font-semibold">
                {t.instruction.unsupportedTitle}:
              </strong>{' '}
              {unsupportedMessage}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDismissedUnsupported(true)}
            aria-label={t.instruction.dismissBtn}
            className="instrument-btn inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-red-800 hover:bg-red-100"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Compact Dismissible 503 Outage Retry / Template Fallback Bar */}
      {isOutage && !dismissedOutage && (
        <div
          role="alert"
          className="motion-panel-enter flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle
              className="h-4 w-4 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <span>{outageMessage || t.instruction.outageBody}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSubmit()}
              className="instrument-btn inline-flex min-h-[30px] items-center rounded-md border border-amber-400 bg-white px-2.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
            >
              {t.instruction.retryBtn}
            </button>
            <button
              type="button"
              onClick={onJumpToTemplates}
              className="instrument-btn inline-flex min-h-[30px] items-center rounded-md bg-amber-700 px-2.5 text-[11px] font-semibold text-white hover:bg-amber-800"
            >
              {t.instruction.useTemplateBtn}
            </button>
            <button
              type="button"
              onClick={() => setDismissedOutage(true)}
              aria-label={t.instruction.dismissBtn}
              className="instrument-btn inline-flex h-7 w-7 items-center justify-center rounded-md text-amber-800 hover:bg-amber-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
