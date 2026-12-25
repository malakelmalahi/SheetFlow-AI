'use client';

import { useState } from 'react';
import {
  AlertOctagon,
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Power,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '@/lib/i18n';
import {
  FilterOperator,
  OperationStep,
  StepExecutionMetric,
} from '@/lib/types';

interface StepEditorProps {
  t: Translations;
  operations: OperationStep[];
  stepMetrics: StepExecutionMetric[];
  availableColumns: string[];
  errorStepIndex?: number;
  errorColumn?: string;
  isRecalculating: boolean;
  onUpdateOperations: (nextOps: OperationStep[]) => void;
}

const OPERATORS: FilterOperator[] = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'];

export function StepEditor({
  t,
  operations,
  stepMetrics,
  availableColumns,
  errorStepIndex,
  errorColumn,
  isRecalculating,
  onUpdateOperations,
}: StepEditorProps) {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState<OperationStep | null>(null);

  const toggleStep = (index: number) => {
    const next = operations.map((op, i) =>
      i === index ? { ...op, enabled: op.enabled === false } : op,
    );
    onUpdateOperations(next);
  };

  const moveStep = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= operations.length) return;
    const next = [...operations];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setEditingIndex(null);
    setDraft(null);
    onUpdateOperations(next);
  };

  const removeStep = (index: number) => {
    const next = operations.filter((_, i) => i !== index);
    setEditingIndex(null);
    setDraft(null);
    onUpdateOperations(next);
  };

  const startEdit = (index: number) => {
    setEditingIndex(index);
    setDraft({ ...operations[index] });
  };

  const saveEdit = () => {
    if (editingIndex === null || !draft) return;
    const next = operations.map((op, i) => (i === editingIndex ? draft : op));
    setEditingIndex(null);
    setDraft(null);
    onUpdateOperations(next);
  };

  const describeStep = (op: OperationStep): string => {
    const parts: string[] = [];
    if (op.column) {
      parts.push(`${t.editor.columnLabel}: "${op.column}"`);
    }
    if (op.type === 'keep' || op.type === 'exclude') {
      const opLabel = t.editor.operators[op.operator || 'eq'] || op.operator;
      parts.push(`${opLabel} "${op.value ?? ''}"`);
    } else if (op.type === 'deduplicate') {
      parts.push(
        `${t.editor.keepLabel}: ${
          op.keep === 'last' ? t.editor.keepLast : t.editor.keepFirst
        }`,
      );
    } else if (op.type === 'sort_text' || op.type === 'sort_numeric') {
      parts.push(
        `${t.editor.orderLabel}: ${
          op.order === 'desc' ? t.editor.orderDesc : t.editor.orderAsc
        }`,
      );
    } else if (op.type === 'rename_column') {
      parts.push(`→ "${op.newName ?? ''}"`);
    }
    return parts.join(' • ');
  };

  return (
    <section
      aria-labelledby="step-editor-title"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="step-editor-title"
            className="text-base font-bold text-slate-900"
          >
            {t.editor.title}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">{t.editor.subtitle}</p>
        </div>

        {isRecalculating && (
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            {t.editor.recalculating}
          </span>
        )}
      </div>

      {operations.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
          {t.editor.emptyState}
        </div>
      ) : (
        <ol className="mt-4 space-y-3">
          {operations.map((op, index) => {
            const isEnabled = op.enabled !== false;
            const metric = stepMetrics.find((m) => m.stepIndex === index);
            const hasError = errorStepIndex === index;
            const isEditing = editingIndex === index && draft !== null;

            return (
              <li
                key={`${op.type}-${index}`}
                className={`rounded-xl border p-3.5 transition ${
                  hasError
                    ? 'border-rose-400 bg-rose-50/70'
                    : isEnabled
                      ? 'border-slate-200 bg-slate-50/50'
                      : 'border-slate-200 bg-slate-100/70 opacity-75'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  {/* Step Info */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex h-6 items-center rounded-md bg-slate-800 px-2 text-xs font-bold text-white">
                        {t.editor.stepLabel} {index + 1}
                      </span>
                      <span className="inline-flex items-center rounded-md bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-900">
                        {t.editor.operations[op.type] || op.type}
                      </span>
                      {!isEnabled && (
                        <span className="inline-flex items-center rounded-md bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">
                          {t.editor.disabledBadge}
                        </span>
                      )}
                      {hasError && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-900">
                          <AlertOctagon className="h-3.5 w-3.5" aria-hidden="true" />
                          {t.preview.stepPrefix} {index + 1}
                          {errorColumn ? ` (${errorColumn})` : ''}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs font-medium text-slate-700">
                      {describeStep(op)}
                    </p>

                    {metric && isEnabled && !hasError && (
                      <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium text-slate-600">
                        <span>
                          {t.editor.remainingRows}:{' '}
                          <strong className="text-slate-900">
                            {metric.remainingRows}
                          </strong>
                        </span>
                        <span>
                          {t.editor.excludedRows}:{' '}
                          <strong className="text-slate-900">
                            {metric.excludedRows}
                          </strong>
                        </span>
                        <span>
                          {t.editor.modifiedValues}:{' '}
                          <strong className="text-slate-900">
                            {metric.modifiedValues}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Step Controls */}
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleStep(index)}
                      title={
                        isEnabled ? t.editor.disableLabel : t.editor.enableLabel
                      }
                      aria-label={
                        isEnabled ? t.editor.disableLabel : t.editor.enableLabel
                      }
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        isEnabled
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      {isEnabled ? t.editor.disableLabel : t.editor.enableLabel}
                    </button>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                      title={t.editor.moveUp}
                      aria-label={`${t.editor.moveUp} ${index + 1}`}
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={index === operations.length - 1}
                      onClick={() => moveStep(index, 1)}
                      title={t.editor.moveDown}
                      aria-label={`${t.editor.moveDown} ${index + 1}`}
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => startEdit(index)}
                      title={t.editor.editBtn}
                      aria-label={`${t.editor.editBtn} ${index + 1}`}
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      title={t.editor.removeBtn}
                      aria-label={`${t.editor.removeBtn} ${index + 1}`}
                      className="rounded-lg border border-slate-300 bg-white p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Edit Form */}
                {isEditing && draft && (
                  <div className="mt-3 grid gap-3 rounded-lg border border-indigo-200 bg-white p-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600">
                        {t.editor.columnLabel}
                      </label>
                      <select
                        value={draft.column || ''}
                        onChange={(e) =>
                          setDraft({ ...draft, column: e.target.value })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        {Array.from(
                          new Set([
                            ...availableColumns,
                            ...(draft.column ? [draft.column] : []),
                          ]),
                        ).map((col) => (
                          <option key={col} value={col}>
                            {col}
                          </option>
                        ))}
                      </select>
                    </div>

                    {(draft.type === 'keep' || draft.type === 'exclude') && (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            {t.editor.operatorLabel}
                          </label>
                          <select
                            value={draft.operator || 'eq'}
                            onChange={(e) =>
                              setDraft({
                                ...draft,
                                operator: e.target.value as FilterOperator,
                              })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                          >
                            {OPERATORS.map((oper) => (
                              <option key={oper} value={oper}>
                                {t.editor.operators[oper]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600">
                            {t.editor.valueLabel}
                          </label>
                          <input
                            type="text"
                            value={String(draft.value ?? '')}
                            onChange={(e) =>
                              setDraft({ ...draft, value: e.target.value })
                            }
                            className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                          />
                        </div>
                      </>
                    )}

                    {draft.type === 'deduplicate' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {t.editor.keepLabel}
                        </label>
                        <select
                          value={draft.keep || 'first'}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              keep: e.target.value as 'first' | 'last',
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                        >
                          <option value="first">{t.editor.keepFirst}</option>
                          <option value="last">{t.editor.keepLast}</option>
                        </select>
                      </div>
                    )}

                    {(draft.type === 'sort_text' ||
                      draft.type === 'sort_numeric') && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {t.editor.orderLabel}
                        </label>
                        <select
                          value={draft.order || 'asc'}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              order: e.target.value as 'asc' | 'desc',
                            })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                        >
                          <option value="asc">{t.editor.orderAsc}</option>
                          <option value="desc">{t.editor.orderDesc}</option>
                        </select>
                      </div>
                    )}

                    {draft.type === 'rename_column' && (
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-600">
                          {t.editor.newNameLabel}
                        </label>
                        <input
                          type="text"
                          value={draft.newName ?? ''}
                          onChange={(e) =>
                            setDraft({ ...draft, newName: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </div>
                    )}

                    <div className="flex items-end gap-2 sm:col-span-3">
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.editor.saveEditBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIndex(null);
                          setDraft(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t.editor.cancelEditBtn}
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
