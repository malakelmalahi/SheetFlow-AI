'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookMarked,
  Database,
  Eye,
  Languages,
  Layers,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useSheetFlow } from '@/context/SheetFlowContext';
import { PrivacyInspectorModal } from './PrivacyInspectorModal';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const mainRef = useRef<HTMLElement>(null);
  const {
    t,
    locale,
    toggleLocale,
    session,
    currentStep,
    handleNewSession,
    setShowPrivacyInspector,
    templates,
  } = useSheetFlow();

  // Update document.title and move focus to main landmark on client-side route change
  useEffect(() => {
    const routeLabel =
      pathname === '/workspace'
        ? t.nav.workspace
        : pathname === '/templates'
          ? t.nav.templates
          : t.nav.upload;
    document.title = `${routeLabel} — ${t.appTitle}`;
  }, [pathname, t.appTitle, t.nav.templates, t.nav.upload, t.nav.workspace]);

  const navItems = [
    {
      href: '/',
      label: t.nav.upload,
      icon: Upload,
      active: pathname === '/',
    },
    {
      href: '/workspace',
      label: t.nav.workspace,
      icon: Layers,
      active: pathname.startsWith('/workspace'),
      badge: session ? `${session.rowCount}` : undefined,
    },
    {
      href: '/templates',
      label: t.nav.templates,
      icon: BookMarked,
      active: pathname.startsWith('/templates'),
      badge: templates.length > 0 ? `${templates.length}` : undefined,
    },
  ];

  const onResetSession = async () => {
    await handleNewSession();
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Skip to content link (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-lg focus:bg-cobalt focus:px-4 focus:py-2.5 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        {t.skipToContent}
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand + Route Tabs */}
          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <Link
              href="/"
              className="instrument-btn flex min-h-[44px] items-center gap-2.5 rounded-lg pe-2"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink bg-ink text-white">
                <Database className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="leading-tight">
                <span className="block text-sm font-bold tracking-tight text-ink">
                  {t.appTitle}
                </span>
                <span className="hidden text-[11px] font-medium text-ink-muted sm:block">
                  Data Pipeline Studio
                </span>
              </div>
            </Link>

            <nav aria-label="Primary" className="flex items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={item.active ? 'page' : undefined}
                    className={`instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      item.active
                        ? 'bg-cobalt-soft text-cobalt border border-cobalt-border'
                        : 'text-ink-secondary hover:bg-subtle hover:text-ink border border-transparent'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                    {item.badge && (
                      <span
                        className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                          item.active
                            ? 'bg-cobalt text-white'
                            : 'bg-subtle text-ink-secondary'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Utilities: Privacy Inspector + Locale + New Session */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPrivacyInspector(true)}
              className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft px-3 text-xs font-semibold text-emeraldSignal hover:bg-emerald-100/80"
            >
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">{t.privacyInspectorBtn}</span>
              <span className="rounded bg-emeraldSignal px-1.5 py-0.5 font-mono text-[10px] text-white tabular-nums">
                0% AI
              </span>
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              aria-label={
                locale === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'
              }
              className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-secondary hover:bg-subtle hover:text-ink"
            >
              <Languages className="h-4 w-4" aria-hidden="true" />
              <span>{t.langToggleLabel}</span>
            </button>

            {session && (
              <button
                type="button"
                onClick={onResetSession}
                className="instrument-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-secondary hover:border-line-strong hover:bg-subtle hover:text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden md:inline">{t.newSession}</span>
              </button>
            )}
          </div>
        </div>

        {/* Interactive 5-Stage Pipeline Progress Strip */}
        <div className="border-t border-line bg-canvas/80">
          <div className="mx-auto flex max-w-[1440px] items-center gap-1.5 overflow-x-auto px-4 py-1.5 sm:px-6">
            {t.stepsNav.map((label, idx) => {
              const stepNum = idx + 1;
              const isDone = currentStep > stepNum;
              const isActive = currentStep === stepNum;
              return (
                <div
                  key={label}
                  className={`flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    isActive
                      ? 'bg-cobalt text-white'
                      : isDone
                        ? 'bg-emeraldSignal-soft text-emeraldSignal border border-emeraldSignal-border'
                        : 'text-ink-muted'
                  }`}
                >
                  <span className="font-mono tabular-nums">
                    {isDone ? '✓' : stepNum}
                  </span>
                  <span>{label.replace(/^\d+\.\s*/, '')}</span>
                </div>
              );
            })}
          </div>
        </div>
      </header>

      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className="flex-1 focus:outline-none"
      >
        {children}
      </main>

      <PrivacyInspectorModal />
    </div>
  );
}
