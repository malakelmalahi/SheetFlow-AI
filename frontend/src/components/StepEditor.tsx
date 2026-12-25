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
  originalRowCount: number;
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
  originalRowCount,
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

  // Track running row count before each step for the 5 → 4 → 3 impact badge
  let runningRows = originalRowCount;

  return (
    <section
      aria-labelledby="step-editor-title"
      className="instrument-surface rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="step-editor-title" className="text-sm font-bold text-ink">
            {t.editor.title}
          </h2>
          <p className="mt-0.5 text-xs text-ink-muted">{t.editor.subtitle}</p>
        </div>

        {isRecalculating && (
          <span
            role="status"
            className="rounded-md border border-cobalt-border bg-cobalt-soft px-2.5 py-1 text-[11px] font-semibold text-cobalt"
          >
            {t.editor.recalculating}
          </span>
        )}
      </div>

      {operations.length === 0 ? (
        <div className="mt-4 rounded-lg border border-dashed border-line-strong bg-canvas px-4 py-8 text-center text-xs text-ink-muted">
          {t.editor.emptyState}
        </div>
      ) : (
        <ol className="mt-4 space-y-2.5">
          {operations.map((op, index) => {
            const isEnabled = op.enabled !== false;
            const isErrorStep = errorStepIndex === index;
            const metric = stepMetrics.find((m) => m.stepIndex === index);
            const prevRows = runningRows;
            if (metric && isEnabled) {
              runningRows = metric.remainingRows;
            }
            const isEditing = editingIndex === index && draft !== null;

            return (
              <li
                key={`${op.type}-${index}`}
                className={`rounded-lg border p-3.5 transition-colors ${
                  isErrorStep
                    ? 'border-red-300 bg-red-50/70'
                    : isEnabled
                      ? 'border-line bg-surface hover:border-line-strong'
                      : 'border-line bg-canvas opacity-70'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded bg-ink px-1.5 font-mono text-[11px] font-bold text-white tabular-nums">
                        {index + 1}
                      </span>

                      <span className="text-xs font-bold text-ink">
                        {t.editor.operations[op.type] || op.type}
                      </span>

                      {!isEnabled && (
                        <span className="rounded bg-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                          {t.editor.disabledBadge}
                        </span>
                      )}

                      {isErrorStep && (
                        <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                          <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                          {errorColumn || t.preview.errorBannerTitle}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs text-ink-secondary">
                      {describeStep(op)}
                    </p>

                    {/* Step-by-step Row Impact Badge (e.g. 5 → 4) */}
                    {metric && isEnabled && (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 rounded border border-cobalt-border bg-cobalt-soft px-2 py-0.5 font-mono font-semibold text-cobalt tabular-nums"
                        >
                          {prevRows} → {metric.remainingRows}
                        </span>
                        {metric.excludedRows > 0 && (
                          <span className="rounded bg-amber-50 px-2 py-0.5 font-mono text-amber-800 tabular-nums">
                            -{metric.excludedRows} {t.editor.excludedRows}
                          </span>
                        )}
                        {metric.modifiedValues > 0 && (
                          <span className="rounded bg-emeraldSignal-soft px-2 py-0.5 font-mono text-emeraldSignal tabular-nums">
                            ~{metric.modifiedValues} {t.editor.modifiedValues}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Single-Pointer Reorder & Control Buttons (>= 44x44px hit area) */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => toggleStep(index)}
                      title={isEnabled ? t.editor.disableLabel : t.editor.enableLabel}
                      aria-label={
                        isEnabled ? t.editor.disableLabel : t.editor.enableLabel
                      }
                      aria-pressed={isEnabled}
                      className={`instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border ${
                        isEnabled
                          ? 'border-emeraldSignal-border bg-emeraldSignal-soft text-emeraldSignal hover:bg-emerald-100'
                          : 'border-line bg-surface text-ink-muted hover:bg-subtle'
                      }`}
                    >
                      <Power className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveStep(index, -1)}
                      title={t.editor.moveUp}
                      aria-label={`${t.editor.moveUp} ${index + 1}`}
                      className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      disabled={index === operations.length - 1}
                      onClick={() => moveStep(index, 1)}
                      title={t.editor.moveDown}
                      aria-label={`${t.editor.moveDown} ${index + 1}`}
                      className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-35"
                    >
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingIndex(null) : startEdit(index)
                      }
                      title={t.editor.editBtn}
                      aria-label={`${t.editor.editBtn} ${index + 1}`}
                      className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-ink-secondary hover:bg-subtle"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => removeStep(index)}
                      title={t.editor.removeBtn}
                      aria-label={`${t.editor.removeBtn} ${index + 1}`}
                      className="instrument-btn inline-flex h-11 w-11 items-center justify-center rounded-lg border border-line bg-surface text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Inline Parameter Editor */}
                {isEditing && draft && (
                  <div className="mt-3 grid gap-3 border-t border-line pt-3 sm:grid-cols-2">
                    {'column' in draft && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                          {t.editor.columnLabel}
                        </label>
                        <select
                          value={draft.column || ''}
                          onChange={(e) =>
                            setDraft({ ...draft, column: e.target.value })
                          }
                          className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                        >
                          {availableColumns.map((col) => (
                            <option key={col} value={col}>
                              {col}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {(draft.type === 'keep' || draft.type === 'exclude') && (
                      <>
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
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
                            className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                          >
                            {OPERATORS.map((oper) => (
                              <option key={oper} value={oper}>
                                {t.editor.operators[oper]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                            {t.editor.valueLabel}
                          </label>
                          <input
                            type="text"
                            value={String(draft.value ?? '')}
                            onChange={(e) =>
                              setDraft({ ...draft, value: e.target.value })
                            }
                            className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
                          />
                        </div>
                      </>
                    )}

                    {draft.type === 'deduplicate' && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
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
                          className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                        >
                          <option value="first">{t.editor.keepFirst}</option>
                          <option value="last">{t.editor.keepLast}</option>
                        </select>
                      </div>
                    )}

                    {(draft.type === 'sort_text' ||
                      draft.type === 'sort_numeric') && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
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
                          className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-2.5 text-xs text-ink"
                        >
                          <option value="asc">{t.editor.orderAsc}</option>
                          <option value="desc">{t.editor.orderDesc}</option>
                        </select>
                      </div>
                    )}

                    {draft.type === 'rename_column' && (
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                          {t.editor.newNameLabel}
                        </label>
                        <input
                          type="text"
                          value={draft.newName || ''}
                          onChange={(e) =>
                            setDraft({ ...draft, newName: e.target.value })
                          }
                          className="min-h-[40px] w-full rounded-lg border border-line-strong bg-surface px-3 text-xs text-ink"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 sm:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIndex(null);
                          setDraft(null);
                        }}
                        className="instrument-btn inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-line bg-surface px-3 text-xs font-semibold text-ink-secondary hover:bg-subtle"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.editor.cancelEditBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="instrument-btn inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-cobalt px-3 text-xs font-semibold text-white hover:bg-cobalt-hover"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.editor.saveEditBtn}</span>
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
