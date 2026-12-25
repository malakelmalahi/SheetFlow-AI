'use client';

import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Hash,
  RefreshCw,
  Type,
  UploadCloud,
} from 'lucide-react';
import { Translations } from '@/lib/i18n';
import { UploadSessionResponse } from '@/lib/types';

interface CsvUploadPanelProps {
  t: Translations;
  session: UploadSessionResponse | null;
  isUploading: boolean;
  uploadError: string | null;
  onUploadFile: (file: File) => void;
}

export function CsvUploadPanel({
  t,
  session,
  isUploading,
  uploadError,
  onUploadFile,
}: CsvUploadPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    onUploadFile(files[0]);
  };

  return (
    <section
      aria-labelledby="upload-section-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="upload-section-title"
            className="text-base font-bold text-slate-900"
          >
            {t.upload.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">{t.upload.subtitle}</p>
        </div>

        {session && (
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            {t.upload.replaceFile}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx,.json,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/json"
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {uploadError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 p-3.5 text-sm text-rose-900"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          <div>
            <p className="font-semibold">{uploadError}</p>
          </div>
        </div>
      )}

      {!session ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFiles(e.dataTransfer.files);
          }}
          className={`mt-4 flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition ${
            isDragging
              ? 'border-indigo-500 bg-indigo-50/70'
              : 'border-slate-300 bg-slate-50/60 hover:border-indigo-400'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-indigo-600">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-800">
            {isUploading ? t.upload.uploading : t.upload.dropzoneTitle}
          </p>
          <p className="mt-1 text-xs text-slate-500">{t.upload.dropzoneHint}</p>
          <button
            type="button"
            disabled={isUploading}
            onClick={() => inputRef.current?.click()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            <FileUp className="h-4 w-4" aria-hidden="true" />
            {isUploading ? t.upload.uploading : t.upload.chooseFile}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* File Metadata */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <div>
                <span className="text-xs font-medium text-emerald-800">
                  {t.upload.fileSummary}:{' '}
                </span>
                <span className="text-sm font-bold text-slate-900">
                  {session.fileName}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-semibold text-slate-700">
              <span>
                {t.upload.rowsLabel}:{' '}
                <strong className="text-slate-900">{session.rowCount}</strong>
              </span>
              <span>
                {t.upload.columnsLabel}:{' '}
                <strong className="text-slate-900">{session.columns.length}</strong>
              </span>
            </div>
          </div>

          {/* Detected Columns & Types */}
          <div className="flex flex-wrap gap-2">
            {session.columns.map((col) => (
              <span
                key={col.name}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
              >
                {col.inferredType === 'number' ? (
                  <Hash className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                ) : (
                  <Type className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                )}
                <span>{col.name}</span>
                <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">
                  {col.inferredType === 'number'
                    ? t.upload.typeNumber
                    : t.upload.typeText}
                </span>
              </span>
            ))}
          </div>

          {/* Initial Sample Preview */}
          {session.sampleRows.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">
                {t.upload.sampleTitle} ({Math.min(session.sampleRows.length, 5)} /{' '}
                {session.rowCount})
              </p>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50">
                    <tr>
                      {session.columns.map((col) => (
                        <th
                          key={col.name}
                          scope="col"
                          className="whitespace-nowrap px-3 py-2 text-start font-semibold text-slate-700"
                        >
                          {col.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {session.sampleRows.slice(0, 5).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {session.columns.map((col) => (
                          <td
                            key={col.name}
                            className="whitespace-nowrap px-3 py-2 text-slate-700"
                          >
                            {row[col.name] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
