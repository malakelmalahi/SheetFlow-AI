'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { ComparisonPreview } from '@/components/ComparisonPreview';
import { CsvUploadPanel } from '@/components/CsvUploadPanel';
import { ExportConfirmDialog } from '@/components/ExportConfirmDialog';
import { HeaderBar } from '@/components/HeaderBar';
import { InstructionPanel } from '@/components/InstructionPanel';
import { StepEditor } from '@/components/StepEditor';
import { TemplatesPanel } from '@/components/TemplatesPanel';
import {
  ApiError,
  applyTemplate,
  createTemplate,
  deleteSession,
  exportCsv,
  interpretInstruction,
  listTemplates,
  previewPlan,
  uploadCsv,
} from '@/lib/api-client';
import { formatApiError, translations } from '@/lib/i18n';
import {
  Locale,
  OperationStep,
  PreviewResult,
  SheetFlowApiErrorPayload,
  TemplateRecord,
  UploadSessionResponse,
} from '@/lib/types';

export default function WorkspacePage() {
  const [locale, setLocale] = useState<Locale>('ar');
  const t = translations[locale];

  // Session & Upload State (F01)
  const [session, setSession] = useState<UploadSessionResponse | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Instruction & AI State (F02)
  const [instruction, setInstruction] = useState('');
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [clarificationQuestion, setClarificationQuestion] = useState<string | null>(null);
  const [unsupportedMessage, setUnsupportedMessage] = useState<string | null>(null);
  const [isOutage, setIsOutage] = useState(false);
  const [outageMessage, setOutageMessage] = useState<string | null>(null);

  // Plan & Preview State (F03, F04, F05)
  const [operations, setOperations] = useState<OperationStep[]>([]);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [planError, setPlanError] = useState<SheetFlowApiErrorPayload | null>(null);

  // Templates State (F07)
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [applyingTemplateId, setApplyingTemplateId] = useState<string | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateSuccess, setTemplateSuccess] = useState<string | null>(null);
  const [mappingState, setMappingState] = useState<{
    template: TemplateRecord;
    missingColumns: string[];
    availableColumns: string[];
  } | null>(null);

  // Export State (F06)
  const [isExporting, setIsExporting] = useState(false);
  const [showConfirmEmpty, setShowConfirmEmpty] = useState(false);

  // Sync HTML dir & lang attributes
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const refreshTemplates = useCallback(async () => {
    setIsLoadingTemplates(true);
    setTemplateError(null);
    try {
      const data = await listTemplates();
      setTemplates(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setTemplateError(formatApiError(err.payload, locale));
      }
    } finally {
      setIsLoadingTemplates(false);
    }
  }, [locale]);

  useEffect(() => {
    refreshTemplates();
  }, [refreshTemplates]);

  const runPreview = useCallback(
    async (sessionId: string, ops: OperationStep[]) => {
      if (ops.length === 0) {
        setPreview(null);
        setPlanError(null);
        return;
      }
      setIsRecalculating(true);
      setPlanError(null);
      try {
        const result = await previewPlan(sessionId, ops);
        setPreview(result);
      } catch (err) {
        if (err instanceof ApiError) {
          setPlanError(err.payload);
        }
      } finally {
        setIsRecalculating(false);
      }
    },
    [],
  );

  const handleUploadFile = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      if (session?.sessionId) {
        deleteSession(session.sessionId).catch(() => undefined);
      }
      const uploaded = await uploadCsv(file);
      setSession(uploaded);
      setOperations([]);
      setPreview(null);
      setPlanError(null);
      setClarificationQuestion(null);
      setUnsupportedMessage(null);
      setIsOutage(false);
      setOutageMessage(null);
      setMappingState(null);
      setTemplateError(null);
      setTemplateSuccess(null);
    } catch (err) {
      if (err instanceof ApiError) {
        setUploadError(formatApiError(err.payload, locale));
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleNewSession = async () => {
    if (session?.sessionId) {
      deleteSession(session.sessionId).catch(() => undefined);
    }
    setSession(null);
    setUploadError(null);
    setInstruction('');
    setClarificationQuestion(null);
    setUnsupportedMessage(null);
    setIsOutage(false);
    setOutageMessage(null);
    setOperations([]);
    setPreview(null);
    setPlanError(null);
    setMappingState(null);
    setTemplateError(null);
    setTemplateSuccess(null);
  };

  const handleInterpret = async () => {
    if (!session || !instruction.trim()) return;
    setIsInterpreting(true);
    setClarificationQuestion(null);
    setUnsupportedMessage(null);
    setIsOutage(false);
    setOutageMessage(null);
    setPlanError(null);

    try {
      const res = await interpretInstruction(session.sessionId, instruction.trim());
      if (res.status === 'success') {
        const normalized = res.operations.map((op) => ({
          ...op,
          enabled: op.enabled !== false,
        }));
        setOperations(normalized);
        await runPreview(session.sessionId, normalized);
      } else if (res.status === 'needs_clarification') {
        setClarificationQuestion(res.question);
      } else if (res.status === 'unsupported') {
        setUnsupportedMessage(res.message);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 503 || err.payload.code === 'LLM_UNAVAILABLE') {
          setIsOutage(true);
          setOutageMessage(formatApiError(err.payload, locale));
        } else {
          setUnsupportedMessage(formatApiError(err.payload, locale));
        }
      }
    } finally {
      setIsInterpreting(false);
    }
  };

  const handleUpdateOperations = async (nextOps: OperationStep[]) => {
    setOperations(nextOps);
    if (!session) return;
    await runPreview(session.sessionId, nextOps);
  };

  const handleSaveTemplate = async (name: string): Promise<boolean> => {
    const activeOps = operations.filter((op) => op.enabled !== false);
    if (activeOps.length === 0) return false;

    setTemplateError(null);
    setTemplateSuccess(null);
    try {
      await createTemplate({ name, operations: activeOps });
      setTemplateSuccess(t.templates.savedSuccess);
      await refreshTemplates();
      return true;
    } catch (err) {
      if (err instanceof ApiError) {
        setTemplateError(formatApiError(err.payload, locale));
      }
      return false;
    }
  };

  const handleApplyTemplate = async (
    template: TemplateRecord,
    columnMapping?: Record<string, string>,
  ) => {
    if (!session) return;
    setApplyingTemplateId(template.id);
    setTemplateError(null);
    setTemplateSuccess(null);
    setPlanError(null);
    setClarificationQuestion(null);
    setUnsupportedMessage(null);

    const mappedOps: OperationStep[] = template.operations_json.map((step) => {
      const cloned: OperationStep = { ...step, enabled: step.enabled !== false };
      if (
        columnMapping &&
        typeof cloned.column === 'string' &&
        typeof columnMapping[cloned.column] === 'string'
      ) {
        cloned.column = columnMapping[cloned.column];
      }
      return cloned;
    });

    try {
      const result = await applyTemplate(
        template.id,
        session.sessionId,
        columnMapping,
      );
      setOperations(mappedOps);
      setPreview(result);
      setMappingState(null);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.payload.code === 'COLUMN_MAPPING_REQUIRED') {
          setMappingState({
            template,
            missingColumns: err.payload.missingColumns || [],
            availableColumns:
              err.payload.availableColumns ||
              session.columns.map((c) => c.name),
          });
        } else if (err.status === 422) {
          setOperations(mappedOps);
          setPreview(null);
          setPlanError(err.payload);
          setMappingState(null);
        } else {
          setTemplateError(formatApiError(err.payload, locale));
        }
      }
    } finally {
      setApplyingTemplateId(null);
    }
  };

  const triggerDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleExport = async (confirmEmpty = false) => {
    if (!session) return;
    setIsExporting(true);
    try {
      const { blob, fileName } = await exportCsv(
        session.sessionId,
        confirmEmpty,
      );
      triggerDownload(blob, fileName);
      setShowConfirmEmpty(false);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.payload.code === 'EMPTY_EXPORT_CONFIRMATION_REQUIRED') {
          setShowConfirmEmpty(true);
        } else {
          setPlanError(err.payload);
        }
      }
    } finally {
      setIsExporting(false);
    }
  };

  const originalColumns = useMemo(
    () => (session ? session.columns.map((c) => c.name) : []),
    [session],
  );

  const currentStep = useMemo(() => {
    if (!session) return 1;
    if (operations.length === 0) return 2;
    if (planError || isRecalculating) return 3;
    if (preview?.valid) return 5;
    return 4;
  }, [session, operations.length, planError, isRecalculating, preview]);

  const canSaveTemplate =
    Boolean(session) &&
    operations.some((op) => op.enabled !== false) &&
    !planError;

  const canExport =
    Boolean(session) &&
    Boolean(preview?.valid) &&
    !planError &&
    !isRecalculating;

  return (
    <div className="min-h-screen bg-slate-50">
      <HeaderBar
        locale={locale}
        t={t}
        currentStep={currentStep}
        hasSession={Boolean(session)}
        onToggleLocale={() => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        onNewSession={handleNewSession}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Step 1: CSV Upload */}
        <CsvUploadPanel
          t={t}
          session={session}
          isUploading={isUploading}
          uploadError={uploadError}
          onUploadFile={handleUploadFile}
        />

        {/* Steps 2–5 become active once a CSV is uploaded */}
        {session && (
          <>
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                {/* Step 2: Natural Language Instruction */}
                <InstructionPanel
                  t={t}
                  instruction={instruction}
                  onChangeInstruction={setInstruction}
                  onSubmit={handleInterpret}
                  isInterpreting={isInterpreting}
                  clarificationQuestion={clarificationQuestion}
                  unsupportedMessage={unsupportedMessage}
                  isOutage={isOutage}
                  outageMessage={outageMessage}
                  onJumpToTemplates={() => {
                    document
                      .getElementById('templates-panel')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />

                {/* Step 3: Step Editor */}
                <StepEditor
                  t={t}
                  operations={operations}
                  stepMetrics={preview?.steps || []}
                  availableColumns={originalColumns}
                  errorStepIndex={planError?.stepIndex}
                  errorColumn={planError?.column}
                  isRecalculating={isRecalculating}
                  onUpdateOperations={handleUpdateOperations}
                />
              </div>

              {/* Saved Templates Panel (F07) */}
              <div className="lg:col-span-5">
                <TemplatesPanel
                  t={t}
                  templates={templates}
                  isLoadingTemplates={isLoadingTemplates}
                  canSaveTemplate={canSaveTemplate}
                  activeOperations={operations}
                  availableColumns={originalColumns}
                  applyingTemplateId={applyingTemplateId}
                  mappingState={mappingState}
                  templateError={templateError}
                  templateSuccess={templateSuccess}
                  onRefreshTemplates={refreshTemplates}
                  onSaveTemplate={handleSaveTemplate}
                  onApplyTemplate={handleApplyTemplate}
                  onCancelMapping={() => setMappingState(null)}
                />
              </div>
            </div>

            {/* Step 4: Before / After Comparison Preview */}
            <ComparisonPreview
              locale={locale}
              t={t}
              originalColumns={originalColumns}
              preview={preview}
              planError={planError}
            />

            {/* Step 5: Independent CSV Export */}
            <ExportConfirmDialog
              t={t}
              canExport={canExport}
              isExporting={isExporting}
              hasPlanError={Boolean(planError)}
              showConfirmEmpty={showConfirmEmpty}
              onExportClick={() => handleExport(false)}
              onConfirmEmptyExport={() => handleExport(true)}
              onCancelEmptyExport={() => setShowConfirmEmpty(false)}
            />
          </>
        )}
      </main>
    </div>
  );
}
