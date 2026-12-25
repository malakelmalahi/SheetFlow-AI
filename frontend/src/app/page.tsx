'use client';

import { ChangeEvent, DragEvent, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  FileSpreadsheet,
  Play,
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
    <div className="min-h-[calc(100vh-58px)] bg-canvas">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:py-16">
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
              className="instrument-btn inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-cobalt px-4 text-xs font-semibold text-white hover:bg-cobalt-hover"
            >
              <span>{t.hero.resumeBtn}</span>
              <DirectionalArrow className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}

        {/* Calm Centered Header */}
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">
            {t.upload.title.replace(/^\d+\.\s*/, '')}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary sm:text-sm">
            {t.upload.subtitle}
          </p>
        </div>

        {/* Centered Dropzone + Quick Sample Triggers */}
        <div className="instrument-surface rounded-xl p-5 sm:p-6">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors ${
              isDragging
                ? 'border-cobalt bg-cobalt-soft'
                : 'border-line-strong bg-canvas/60 hover:border-cobalt/60'
            }`}
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-cobalt">
              <Upload className="h-5 w-5" aria-hidden="true" />
            </div>

            <p className="text-sm font-semibold text-ink">
              {isUploading ? t.upload.uploading : t.upload.dropzoneTitle}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {t.upload.dropzoneHint}
            </p>

            {/* Supported Format Badges */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {['.CSV', '.XLSX', '.JSON'].map((ext) => (
                <span
                  key={ext}
                  className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-semibold text-ink-secondary shadow-2xs"
                >
                  {ext}
                </span>
              ))}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json"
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

          {/* Quick Sample Triggers */}
          <div className="mt-5 border-t border-line pt-4">
            <h2 className="mb-2.5 text-xs font-semibold text-ink-secondary">
              {t.hero.demoTitle}
            </h2>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={isUploading || loadingSampleKey !== null}
                onClick={() => onLoadDemo('orders-sample')}
                className="instrument-btn flex min-h-[52px] items-center gap-3 rounded-lg border border-line bg-canvas p-3 text-start hover:border-cobalt hover:bg-cobalt-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cobalt text-white">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-semibold text-ink">
                    {loadingSampleKey === 'orders-sample'
                      ? t.hero.demoLoading
                      : 'orders-sample.csv'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {t.hero.demoStandardDesc}
                  </div>
                </div>
              </button>

              <button
                type="button"
                disabled={isUploading || loadingSampleKey !== null}
                onClick={() => onLoadDemo('orders-renamed-sample')}
                className="instrument-btn flex min-h-[52px] items-center gap-3 rounded-lg border border-line bg-canvas p-3 text-start hover:border-cobalt hover:bg-cobalt-soft/40 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line-strong bg-surface text-ink">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-mono text-xs font-semibold text-ink">
                    {loadingSampleKey === 'orders-renamed-sample'
                      ? t.hero.demoLoading
                      : 'orders-renamed-sample.csv'}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-ink-muted">
                    {t.hero.demoRenamedDesc}
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
