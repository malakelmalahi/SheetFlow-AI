'use client';

import { useEffect, useState } from 'react';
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
  ArithmeticOperator,
  FilterOperator,
  OperationStep,
  StepExecutionMetric,
} from '@/lib/types';

interface StepEditorProps {
  t: Translations;
  isOpen: boolean;
  onClose: () => void;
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
const ARITHMETIC_OPERATORS: ArithmeticOperator[] = ['+', '-', '*', '/'];
const DATE_FORMATS = ['YYYY-MM-DD', 'DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY/MM/DD'];

export function StepEditor({
  t,
  isOpen,
  onClose,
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

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && window.innerWidth < 1024) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
      parts.push(op.column);
    }
    if (op.type === 'keep' || op.type === 'exclude') {
      const opLabel = t.editor.operators[op.operator || 'eq'] || op.operator;
      parts.push(`${opLabel} "${op.value ?? ''}"`);
    } else if (op.type === 'deduplicate') {
      parts.push(op.keep === 'last' ? t.editor.keepLast : t.editor.keepFirst);
    } else if (op.type === 'sort_text' || op.type === 'sort_numeric') {
      parts.push(op.order === 'desc' ? t.editor.orderDesc : t.editor.orderAsc);
    } else if (op.type === 'rename_column') {
      parts.push(`→ ${op.newName ?? ''}`);
    } else if (op.type === 'normalize_date') {
      parts.push(op.targetFormat || 'YYYY-MM-DD');
    } else if (op.type === 'normalize_phone') {
      if (op.countryCode) parts.push(op.countryCode);
    } else if (op.type === 'fill_missing') {
      parts.push(
        op.strategy === 'drop_row'
          ? t.editor.strategyDropRow
          : `= "${op.value ?? ''}"`,
      );
    } else if (op.type === 'split_column') {
      parts.push(
        `"${op.delimiter ?? ''}" → ${(op.newColumns || []).join(', ')}`,
      );
    } else if (op.type === 'merge_columns') {
      parts.push(
        `${(op.columns || []).join(' + ')} → ${op.newColumn ?? ''}`,
      );
    } else if (op.type === 'computed_column') {
      const right = op.rightColumn || String(op.rightValue ?? '');
      parts.push(
        `${op.newColumn ?? ''} = ${op.leftColumn ?? ''} ${op.operator ?? '+'} ${right}`,
      );
    } else if (op.type === 'fuzzy_deduplicate') {
      parts.push(
        `${Math.round((op.threshold ?? 0.85) * 100)}% • ${
          op.keep === 'last' ? t.editor.keepLast : t.editor.keepFirst
        }`,
      );
    }
    return parts.join(' • ');
  };

  let runningRows = originalRowCount;

  const drawerContent = (
    <aside
      aria-labelledby="step-editor-title"
      className="instrument-surface flex h-full flex-col rounded-xl bg-surface lg:max-h-[calc(100vh-190px)]"
    >
      {/* Drawer Header */}
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 id="step-editor-title" className="text-xs font-bold text-ink">
              {t.editor.title}
            </h2>
            {operations.length > 0 && (
              <span className="rounded bg-subtle px-1.5 py-0.5 font-mono text-[10px] font-semibold text-ink-secondary tabular-nums">
                {operations.length}
              </span>
            )}
          </div>
          {isRecalculating ? (
            <p role="status" className="mt-0.5 text-[11px] font-medium text-cobalt">
              {t.editor.recalculating}
            </p>
          ) : (
            <p className="mt-0.5 truncate text-[11px] text-ink-muted">
              {t.editor.subtitle}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label={t.editor.closeDrawer}
          title={t.editor.closeDrawer}
          className="instrument-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-subtle hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step List */}
      <div className="flex-1 overflow-y-auto p-3">
        {operations.length === 0 ? (
          <div className="rounded-lg border border-dashed border-line-strong bg-canvas px-4 py-8 text-center text-xs text-ink-muted">
            {t.editor.emptyState}
          </div>
        ) : (
          <ol className="space-y-2">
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
                  className={`rounded-lg border p-3 transition-colors ${
                    isErrorStep
                      ? 'border-red-300 bg-red-50/70'
                      : isEnabled
                        ? 'border-line bg-surface hover:border-line-strong'
                        : 'border-line bg-canvas opacity-65'
                  }`}
                >
                  {/* Top Row: Step # + Operation + Controls */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded bg-ink px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                          {index + 1}
                        </span>
                        <span className="text-xs font-semibold text-ink">
                          {t.editor.operations[op.type] || op.type}
                        </span>
                        {!isEnabled && (
                          <span className="rounded bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-muted">
                            {t.editor.disabledBadge}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 truncate font-mono text-[11px] text-ink-secondary">
                        {describeStep(op)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStep(index)}
                      title={
                        isEnabled
                          ? t.editor.disableLabel
                          : t.editor.enableLabel
                      }
                      aria-label={
                        isEnabled
                          ? t.editor.disableLabel
                          : t.editor.enableLabel
                      }
                      aria-pressed={isEnabled}
                      className={`instrument-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                        isEnabled
                          ? 'border-emeraldSignal-border bg-emeraldSignal-soft text-emeraldSignal hover:bg-emerald-100'
                          : 'border-line bg-surface text-ink-muted hover:bg-subtle'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Error Tag if invalid */}
                  {isErrorStep && (
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-semibold text-red-800">
                      <AlertOctagon className="h-3 w-3" aria-hidden="true" />
                      <span>{errorColumn || t.preview.errorBannerTitle}</span>
                    </div>
                  )}

                  {/* Bottom Row: Impact Badges + Reorder/Edit/Delete */}
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-line/60 pt-2">
                    <div className="flex flex-wrap items-center gap-1 text-[10px]">
                      {metric && isEnabled && (
                        <>
                          <span
                            dir="ltr"
                            className="inline-flex items-center rounded border border-cobalt-border bg-cobalt-soft px-1.5 py-0.5 font-mono font-semibold text-cobalt tabular-nums"
                          >
                            {prevRows} → {metric.remainingRows}
                          </span>
                          {metric.excludedRows > 0 && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-amber-800 tabular-nums">
                              -{metric.excludedRows}
                            </span>
                          )}
                          {metric.modifiedValues > 0 && (
                            <span className="rounded bg-emeraldSignal-soft px-1.5 py-0.5 font-mono text-emeraldSignal tabular-nums">
                              ~{metric.modifiedValues}
                            </span>
                          )}
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveStep(index, -1)}
                        title={t.editor.moveUp}
                        aria-label={`${t.editor.moveUp} ${index + 1}`}
                        className="instrument-btn inline-flex h-7 w-7 items-center justify-center rounded border border-line bg-surface text-ink-secondary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={index === operations.length - 1}
                        onClick={() => moveStep(index, 1)}
                        title={t.editor.moveDown}
                        aria-label={`${t.editor.moveDown} ${index + 1}`}
                        className="instrument-btn inline-flex h-7 w-7 items-center justify-center rounded border border-line bg-surface text-ink-secondary hover:bg-subtle disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          isEditing ? setEditingIndex(null) : startEdit(index)
                        }
                        title={t.editor.editBtn}
                        aria-label={`${t.editor.editBtn} ${index + 1}`}
                        className="instrument-btn inline-flex h-7 w-7 items-center justify-center rounded border border-line bg-surface text-ink-secondary hover:bg-subtle"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeStep(index)}
                        title={t.editor.removeBtn}
                        aria-label={`${t.editor.removeBtn} ${index + 1}`}
                        className="instrument-btn inline-flex h-7 w-7 items-center justify-center rounded border border-line bg-surface text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Parameter Editor */}
                  {isEditing && draft && (
                    <div className="mt-2.5 grid gap-2.5 border-t border-line pt-2.5">
                      {'column' in draft &&
                        draft.type !== 'merge_columns' &&
                        draft.type !== 'computed_column' && (
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                            {t.editor.columnLabel}
                          </label>
                          <select
                            value={draft.column || ''}
                            onChange={(e) =>
                              setDraft({ ...draft, column: e.target.value })
                            }
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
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
                        <div className="grid grid-cols-2 gap-2">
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
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                            >
                              {OPERATORS.map((oper) => (
                                <option key={oper} value={oper}>
                                  {t.editor.operators[oper]}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.valueLabel}
                            </label>
                            <input
                              type="text"
                              value={String(draft.value ?? '')}
                              onChange={(e) =>
                                setDraft({ ...draft, value: e.target.value })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                        </div>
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
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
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
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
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
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                          />
                        </div>
                      )}

                      {draft.type === 'normalize_date' && (
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                            {t.editor.targetFormatLabel}
                          </label>
                          <select
                            value={draft.targetFormat || 'YYYY-MM-DD'}
                            onChange={(e) =>
                              setDraft({ ...draft, targetFormat: e.target.value })
                            }
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                          >
                            {DATE_FORMATS.map((fmt) => (
                              <option key={fmt} value={fmt}>
                                {fmt}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {draft.type === 'normalize_phone' && (
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                            {t.editor.countryCodeLabel}
                          </label>
                          <input
                            type="text"
                            value={draft.countryCode || ''}
                            placeholder="+966"
                            onChange={(e) =>
                              setDraft({ ...draft, countryCode: e.target.value })
                            }
                            className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                          />
                        </div>
                      )}

                      {draft.type === 'fill_missing' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.strategyLabel}
                            </label>
                            <select
                              value={draft.strategy || 'value'}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  strategy: e.target.value as 'value' | 'drop_row',
                                })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                            >
                              <option value="value">{t.editor.strategyValue}</option>
                              <option value="drop_row">{t.editor.strategyDropRow}</option>
                            </select>
                          </div>
                          {(draft.strategy || 'value') === 'value' && (
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.valueLabel}
                              </label>
                              <input
                                type="text"
                                value={String(draft.value ?? '')}
                                onChange={(e) =>
                                  setDraft({ ...draft, value: e.target.value })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {draft.type === 'split_column' && (
                        <div className="grid gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.delimiterLabel}
                            </label>
                            <input
                              type="text"
                              value={draft.delimiter || ''}
                              onChange={(e) =>
                                setDraft({ ...draft, delimiter: e.target.value })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.newColumnsLabel}
                            </label>
                            <input
                              type="text"
                              value={(draft.newColumns || []).join(', ')}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  newColumns: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                        </div>
                      )}

                      {draft.type === 'merge_columns' && (
                        <div className="grid gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.columnsLabel}
                            </label>
                            <input
                              type="text"
                              value={(draft.columns || []).join(', ')}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  columns: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.delimiterLabel}
                              </label>
                              <input
                                type="text"
                                value={draft.delimiter ?? ' '}
                                onChange={(e) =>
                                  setDraft({ ...draft, delimiter: e.target.value })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.newColumnLabel}
                              </label>
                              <input
                                type="text"
                                value={draft.newColumn || ''}
                                onChange={(e) =>
                                  setDraft({ ...draft, newColumn: e.target.value })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {draft.type === 'computed_column' && (
                        <div className="grid gap-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.newColumnLabel}
                            </label>
                            <input
                              type="text"
                              value={draft.newColumn || ''}
                              onChange={(e) =>
                                setDraft({ ...draft, newColumn: e.target.value })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div className="col-span-2">
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.leftColumnLabel}
                              </label>
                              <select
                                value={draft.leftColumn || ''}
                                onChange={(e) =>
                                  setDraft({ ...draft, leftColumn: e.target.value })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                              >
                                {availableColumns.map((col) => (
                                  <option key={col} value={col}>
                                    {col}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.operatorLabel}
                              </label>
                              <select
                                value={draft.operator || '+'}
                                onChange={(e) =>
                                  setDraft({
                                    ...draft,
                                    operator: e.target.value as ArithmeticOperator,
                                  })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                              >
                                {ARITHMETIC_OPERATORS.map((oper) => (
                                  <option key={oper} value={oper}>
                                    {oper}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.rightColumnLabel}
                              </label>
                              <select
                                value={draft.rightColumn || ''}
                                onChange={(e) =>
                                  setDraft({
                                    ...draft,
                                    rightColumn: e.target.value || undefined,
                                  })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                              >
                                <option value="">—</option>
                                {availableColumns.map((col) => (
                                  <option key={col} value={col}>
                                    {col}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                                {t.editor.rightValueLabel}
                              </label>
                              <input
                                type="number"
                                step="any"
                                value={draft.rightValue ?? ''}
                                onChange={(e) =>
                                  setDraft({
                                    ...draft,
                                    rightValue:
                                      e.target.value === ''
                                        ? undefined
                                        : Number(e.target.value),
                                  })
                                }
                                className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {draft.type === 'fuzzy_deduplicate' && (
                        <div className="grid grid-cols-2 gap-2">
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
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2 text-xs text-ink"
                            >
                              <option value="first">{t.editor.keepFirst}</option>
                              <option value="last">{t.editor.keepLast}</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-ink-secondary">
                              {t.editor.thresholdLabel}
                            </label>
                            <input
                              type="number"
                              min="0.1"
                              max="1"
                              step="0.05"
                              value={draft.threshold ?? 0.85}
                              onChange={(e) =>
                                setDraft({
                                  ...draft,
                                  threshold: Number(e.target.value),
                                })
                              }
                              className="min-h-[36px] w-full rounded-md border border-line-strong bg-surface px-2.5 text-xs text-ink"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-end gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIndex(null);
                            setDraft(null);
                          }}
                          className="instrument-btn inline-flex min-h-[32px] items-center gap-1 rounded-md border border-line bg-surface px-2.5 text-[11px] font-semibold text-ink-secondary hover:bg-subtle"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          <span>{t.editor.cancelEditBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="instrument-btn inline-flex min-h-[32px] items-center gap-1 rounded-md bg-cobalt px-2.5 text-[11px] font-semibold text-white hover:bg-cobalt-hover"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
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
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Collapsible Side Panel */}
      <div className="hidden lg:block lg:w-[340px] xl:w-[360px] shrink-0 motion-panel-enter">
        {drawerContent}
      </div>

      {/* Mobile / Tablet Slide-Over Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="step-editor-title"
        className="fixed inset-0 z-40 flex justify-end bg-slate-950/45 backdrop-blur-[1px] lg:hidden motion-backdrop-enter"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="h-full w-full max-w-sm p-3 motion-modal-enter">
          {drawerContent}
        </div>
      </div>
    </>
  );
}
