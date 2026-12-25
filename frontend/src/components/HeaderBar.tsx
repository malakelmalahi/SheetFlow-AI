'use client';

import { FileSpreadsheet, Globe, RotateCcw, ShieldCheck } from 'lucide-react';
import { Translations } from '@/lib/i18n';
import { Locale } from '@/lib/types';

interface HeaderBarProps {
  locale: Locale;
  t: Translations;
  currentStep: number; // 1..5
  hasSession: boolean;
  onToggleLocale: () => void;
  onNewSession: () => void;
}

export function HeaderBar({
  t,
  currentStep,
  hasSession,
  onToggleLocale,
  onNewSession,
}: HeaderBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Privacy Badge */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900">
                  {t.appTitle}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  {t.privacyBadge}
                </span>
              </div>
              <p className="text-xs text-slate-500">{t.appSubtitle}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLocale}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              {t.langToggleLabel}
            </button>

            {hasSession && (
              <button
                type="button"
                onClick={onNewSession}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                {t.newSession}
              </button>
            )}
          </div>
        </div>

        {/* 5-Step Progress Indicator */}
        <nav aria-label="Workflow steps" className="mt-3">
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {t.stepsNav.map((label, index) => {
              const stepNum = index + 1;
              const isActive = stepNum === currentStep;
              const isCompleted = stepNum < currentStep;
              return (
                <li
                  key={label}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                      : isCompleted
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isActive
                        ? 'bg-indigo-600 text-white'
                        : isCompleted
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {stepNum}
                  </span>
                  <span className="truncate">{label.replace(/^\d+\.\s*/, '')}</span>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </header>
  );
}
