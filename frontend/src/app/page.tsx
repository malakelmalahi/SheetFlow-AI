'use client';

import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Cpu,
  FileSpreadsheet,
  Lock,
  Play,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { SampleDatasetKey, useSheetFlow } from '@/context/SheetFlowContext';

export default function OnboardingPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const {
    t,
    locale,
    session,
    isUploading,
    loadingSampleKey,
    uploadError,
    handleUploadFile,
    loadSampleCsv,
    setShowPrivacyInspector,
  } = useSheetFlow();

  const DirectionalArrow = locale === 'ar' ? ArrowLeft : ArrowRight;

  const onFileSelected = async (file?: File) => {
    if (!file) return;
    const ok = await handleUploadFile(file);
    if (ok) {
      router.push('/workspace');
    }
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    onFileSelected(file);
    e.target.value = '';
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    onFileSelected(file);
  };

  const onLoadDemo = async (sampleKey: SampleDatasetKey) => {
    const ok = await loadSampleCsv(sampleKey);
    if (ok) {
      router.push('/workspace');
    }
  };

  return (
    <div className="instrument-grid-bg min-h-[calc(100vh-110px)]">
      <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:py-12">
        {/* Active Session Resume Strip */}
        {session && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cobalt-border bg-cobalt-soft px-4 py-3">
            <div className="flex items-center gap-2.5 text-xs font-semibold text-cobalt">
              <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.hero.resumeBanner}</span>
              <span className="font-mono font-bold">{session.fileName}</span>
              <span className="rounded bg-white/80 px-2 py-0.5 font-mono text-[11px] tabular-nums">
                {session.rowCount} × {session.columns.length}
              </span>
            </div>
            <Link
              href="/workspace"
              className="instrument-btn inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover"
            >
              <span>{t.hero.resumeBtn}</span>
              <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Asymmetric Studio Grid */}
        <div className="grid items-start gap-8 lg:grid-cols-12">
          {/* Primary Column: Hero + Dropzone + Live Demo */}
          <div className="space-y-6 lg:col-span-7">
            <div className="space-y-3">
              <div className="motion-stagger-1 inline-flex items-center gap-2 rounded-md border border-emeraldSignal-border bg-emeraldSignal-soft px-2.5 py-1 text-xs font-semibold text-emeraldSignal">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.privacyBadge}</span>
              </div>

              <div className="motion-stagger-2 space-y-3">
              <h1 className="max-w-2xl text-2xl font-bold leading-snug tracking-tight text-ink sm:text-3xl lg:text-[34px]">
                {t.hero.headline}
              </h1>

              <p className="max-w-xl text-sm leading-relaxed text-ink-secondary sm:text-base">
                {t.hero.subheadline}
              </p>
              </div>
            </div>

            {/* Interactive Dropzone */}
            <div className="motion-stagger-3 instrument-surface rounded-xl p-5 sm:p-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={onDrop}
                className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? 'border-cobalt bg-cobalt-soft'
                    : 'border-line-strong bg-canvas/60 hover:border-cobalt/60'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-line bg-surface text-cobalt">
                  <Upload className="h-5 w-5" aria-hidden="true" />
                </div>

                <p className="text-sm font-semibold text-ink">
                  {isUploading ? t.upload.uploading : t.upload.dropzoneTitle}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  {t.upload.dropzoneHint}
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  onChange={onInputChange}
                  className="hidden"
                  aria-label={t.upload.chooseFile}
                />

                <button
                  type="button"
                  disabled={isUploading || loadingSampleKey !== null}
                  onClick={() => fileInputRef.current?.click()}
                  className="instrument-btn mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cobalt px-5 text-xs font-semibold text-white hover:bg-cobalt-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isUploading ? t.upload.uploading : t.upload.chooseFile}
                  </span>
                </button>
              </div>

              {uploadError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                    aria-hidden="true"
                  />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* One-Click Live Demo Section */}
              <div className="mt-6 border-t border-line pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-xs font-bold text-ink-secondary">
                    {t.hero.demoTitle}
                  </h2>
                  <span dir="ltr" className="font-mono text-[11px] text-ink-muted">
                    1-Click Hackathon Demo
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    disabled={isUploading || loadingSampleKey !== null}
                    onClick={() => onLoadDemo('orders-sample')}
                    className="instrument-btn flex min-h-[56px] items-start gap-3 rounded-lg border border-line bg-canvas p-3.5 text-start hover:border-cobalt hover:bg-cobalt-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cobalt text-white">
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-ink">
                        {loadingSampleKey === 'orders-sample'
                          ? t.hero.demoLoading
                          : t.hero.demoStandardLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                        {t.hero.demoStandardDesc}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={isUploading || loadingSampleKey !== null}
                    onClick={() => onLoadDemo('orders-renamed-sample')}
                    className="instrument-btn flex min-h-[56px] items-start gap-3 rounded-lg border border-line bg-canvas p-3.5 text-start hover:border-cobalt hover:bg-cobalt-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line-strong bg-surface text-ink">
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-ink">
                        {loadingSampleKey === 'orders-renamed-sample'
                          ? t.hero.demoLoading
                          : t.hero.demoRenamedLabel}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                        {t.hero.demoRenamedDesc}
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Secondary Column: Schema-Only Privacy Architecture Card */}
          <aside className="motion-stagger-4 instrument-surface rounded-xl p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <h2 className="text-sm font-bold text-ink">
                {t.hero.architectureTitle}
              </h2>
              <button
                type="button"
                onClick={() => setShowPrivacyInspector(true)}
                className="instrument-btn min-h-[36px] rounded-md border border-emeraldSignal-border bg-emeraldSignal-soft px-2.5 text-[11px] font-semibold text-emeraldSignal hover:bg-emerald-100/80"
              >
                {t.privacyInspectorBtn}
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {/* Local Vault Box */}
              <div className="rounded-lg border border-line bg-canvas p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-ink">
                  <Lock className="h-4 w-4 text-ink-secondary" aria-hidden="true" />
                  <span>{t.hero.architectureLocalTitle}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  {t.hero.architectureLocalDesc}
                </p>
                <div
                  dir="ltr"
                  className="mt-3 rounded border border-line bg-surface p-2.5 font-mono text-[11px] text-ink-secondary"
                >
                  <div className="flex items-center justify-between border-b border-line pb-1 text-[10px] text-ink-muted">
                    <span>order_id, customer_name, status, amount</span>
                    <span className="text-red-700 font-semibold">NEVER SENT</span>
                  </div>
                  <div className="mt-1.5 text-ink-muted">
                    00101, &quot;  أحمد علي  &quot;, مكتمل, 120
                  </div>
                </div>
              </div>

              {/* Schema-only AI Box */}
              <div className="rounded-lg border border-emeraldSignal-border bg-emeraldSignal-soft/60 p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-emeraldSignal">
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                  <span>{t.hero.architectureAiTitle}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {t.hero.architectureAiDesc}
                </p>
                <pre
                  dir="ltr"
                  className="mt-3 overflow-x-auto rounded border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-emerald-300"
                >{`{
  "columns": [
    { "name": "order_id", "inferredType": "text" },
    { "name": "amount", "inferredType": "number" }
  ],
  "rowsSent": 0
}`}</pre>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
