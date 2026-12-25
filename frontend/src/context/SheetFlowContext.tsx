'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ApiError,
  applyTemplate as apiApplyTemplate,
  createTemplate as apiCreateTemplate,
  deleteSession as apiDeleteSession,
  exportCsv as apiExportCsv,
  interpretInstruction as apiInterpretInstruction,
  listTemplates as apiListTemplates,
  previewPlan as apiPreviewPlan,
  uploadCsv as apiUploadCsv,
} from '@/lib/api-client';
import { formatApiError, Translations, translations } from '@/lib/i18n';
import {
  ExportFormat,
  Locale,
  OperationStep,
  PreviewResult,
  SheetFlowApiErrorPayload,
  TemplateRecord,
  UploadSessionResponse,
} from '@/lib/types';

export type SampleDatasetKey = 'orders-sample' | 'orders-renamed-sample';

export interface MappingState {
  template: TemplateRecord;
  missingColumns: string[];
  availableColumns: string[];
}

interface SheetFlowContextValue {
  locale: Locale;
  setLocale: React.Dispatch<React.SetStateAction<Locale>>;
  toggleLocale: () => void;
  t: Translations;

  session: UploadSessionResponse | null;
  isUploading: boolean;
  loadingSampleKey: SampleDatasetKey | null;
  uploadError: string | null;

  instruction: string;
  setInstruction: (value: string) => void;
  isInterpreting: boolean;
  clarificationQuestion: string | null;
  unsupportedMessage: string | null;
  isOutage: boolean;
  outageMessage: string | null;

  operations: OperationStep[];
  preview: PreviewResult | null;
  isRecalculating: boolean;
  planError: SheetFlowApiErrorPayload | null;

  templates: TemplateRecord[];
  isLoadingTemplates: boolean;
  applyingTemplateId: string | null;
  templateError: string | null;
  templateSuccess: string | null;
  mappingState: MappingState | null;
  setMappingState: (state: MappingState | null) => void;

  isExporting: boolean;
  exportFormat: ExportFormat;
  setExportFormat: (format: ExportFormat) => void;
  showConfirmEmpty: boolean;
  setShowConfirmEmpty: (open: boolean) => void;

  showPrivacyInspector: boolean;
  setShowPrivacyInspector: (open: boolean) => void;

  originalColumns: string[];
  currentStep: number;
  canSaveTemplate: boolean;
  canExport: boolean;

  handleUploadFile: (file: File, sheetName?: string) => Promise<boolean>;
  handleSelectSheet: (sheetName: string) => Promise<boolean>;
  loadSampleCsv: (sampleKey: SampleDatasetKey) => Promise<boolean>;
  handleNewSession: () => Promise<void>;
  handleInterpret: (overrideInstruction?: string) => Promise<void>;
  handleUpdateOperations: (nextOps: OperationStep[]) => Promise<void>;
  refreshTemplates: () => Promise<void>;
  handleSaveTemplate: (name: string) => Promise<boolean>;
  handleApplyTemplate: (
    template: TemplateRecord,
    columnMapping?: Record<string, string>,
  ) => Promise<boolean>;
  handleExport: (confirmEmpty?: boolean, formatOverride?: ExportFormat) => Promise<void>;
}

const SheetFlowContext = createContext<SheetFlowContextValue | null>(null);

export function SheetFlowProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>('ar');
  const t = translations[locale];

  // Session & Upload State (F01)
  const [session, setSession] = useState<UploadSessionResponse | null>(null);
  const [lastUploadedFile, setLastUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingSampleKey, setLoadingSampleKey] =
    useState<SampleDatasetKey | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Instruction & AI State (F02)
  const [instruction, setInstruction] = useState('');
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [clarificationQuestion, setClarificationQuestion] = useState<
    string | null
  >(null);
  const [unsupportedMessage, setUnsupportedMessage] = useState<string | null>(
    null,
  );
  const [isOutage, setIsOutage] = useState(false);
  const [outageMessage, setOutageMessage] = useState<string | null>(null);

  // Plan & Preview State (F03, F04, F05)
  const [operations, setOperations] = useState<OperationStep[]>([]);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [planError, setPlanError] = useState<SheetFlowApiErrorPayload | null>(
    null,
  );

  // Templates State (F07)
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [applyingTemplateId, setApplyingTemplateId] = useState<string | null>(
    null,
  );
  const [templateError, setTemplateError] = useState<string | null>(null);
  const [templateSuccess, setTemplateSuccess] = useState<string | null>(null);
  const [mappingState, setMappingState] = useState<MappingState | null>(null);

  // Export & Privacy Inspector State
  const [isExporting, setIsExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [showConfirmEmpty, setShowConfirmEmpty] = useState(false);
  const [showPrivacyInspector, setShowPrivacyInspector] = useState(false);

  // Sync HTML dir & lang attributes
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const refreshTemplates = useCallback(async () => {
    setIsLoadingTemplates(true);
    setTemplateError(null);
    try {
      const data = await apiListTemplates();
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
        const result = await apiPreviewPlan(sessionId, ops);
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

  const handleUploadFile = useCallback(
    async (file: File, sheetName?: string): Promise<boolean> => {
      setIsUploading(true);
      setUploadError(null);
      try {
        if (session?.sessionId) {
          apiDeleteSession(session.sessionId).catch(() => undefined);
        }
        const uploaded = await apiUploadCsv(file, sheetName);
        setLastUploadedFile(file);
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
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setUploadError(formatApiError(err.payload, locale));
        }
        return false;
      } finally {
        setIsUploading(false);
      }
    },
    [locale, session?.sessionId],
  );

  const handleSelectSheet = useCallback(
    async (sheetName: string): Promise<boolean> => {
      if (!lastUploadedFile) return false;
      return handleUploadFile(lastUploadedFile, sheetName);
    },
    [handleUploadFile, lastUploadedFile],
  );

  const loadSampleCsv = useCallback(
    async (sampleKey: SampleDatasetKey): Promise<boolean> => {
      setLoadingSampleKey(sampleKey);
      setUploadError(null);
      try {
        const fileName =
          sampleKey === 'orders-renamed-sample'
            ? 'orders-renamed-sample.csv'
            : 'orders-sample.csv';
        const response = await fetch(`/samples/${fileName}`);
        if (!response.ok) {
          throw new Error('Failed to load sample CSV');
        }
        const text = await response.text();
        const file = new File([text], fileName, { type: 'text/csv' });
        return await handleUploadFile(file);
      } catch {
        setUploadError(
          locale === 'ar'
            ? 'تعذّر تحميل ملف العينة الجاهز.'
            : 'Unable to load the sample CSV dataset.',
        );
        return false;
      } finally {
        setLoadingSampleKey(null);
      }
    },
    [handleUploadFile, locale],
  );

  const handleNewSession = useCallback(async () => {
    if (session?.sessionId) {
      apiDeleteSession(session.sessionId).catch(() => undefined);
    }
    setSession(null);
    setLastUploadedFile(null);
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
  }, [session?.sessionId]);

  const handleInterpret = useCallback(
    async (overrideInstruction?: string) => {
      const textToInterpret = (overrideInstruction ?? instruction).trim();
      if (!session || !textToInterpret) return;
      if (overrideInstruction !== undefined) {
        setInstruction(overrideInstruction);
      }
      setIsInterpreting(true);
      setClarificationQuestion(null);
      setUnsupportedMessage(null);
      setIsOutage(false);
      setOutageMessage(null);
      setPlanError(null);

      try {
        const res = await apiInterpretInstruction(
          session.sessionId,
          textToInterpret,
        );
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
    },
    [instruction, locale, runPreview, session],
  );

  const handleUpdateOperations = useCallback(
    async (nextOps: OperationStep[]) => {
      setOperations(nextOps);
      if (!session) return;
      await runPreview(session.sessionId, nextOps);
    },
    [runPreview, session],
  );

  const handleSaveTemplate = useCallback(
    async (name: string): Promise<boolean> => {
      const activeOps = operations.filter((op) => op.enabled !== false);
      if (activeOps.length === 0) return false;

      setTemplateError(null);
      setTemplateSuccess(null);
      try {
        await apiCreateTemplate({ name, operations: activeOps });
        setTemplateSuccess(t.templates.savedSuccess);
        await refreshTemplates();
        return true;
      } catch (err) {
        if (err instanceof ApiError) {
          setTemplateError(formatApiError(err.payload, locale));
        }
        return false;
      }
    },
    [locale, operations, refreshTemplates, t.templates.savedSuccess],
  );

  const handleApplyTemplate = useCallback(
    async (
      template: TemplateRecord,
      columnMapping?: Record<string, string>,
    ): Promise<boolean> => {
      if (!session) return false;
      setApplyingTemplateId(template.id);
      setTemplateError(null);
      setTemplateSuccess(null);
      setPlanError(null);
      setClarificationQuestion(null);
      setUnsupportedMessage(null);

      const mappedOps: OperationStep[] = template.operations_json.map(
        (step) => {
          const cloned: OperationStep = {
            ...step,
            enabled: step.enabled !== false,
          };
          if (
            columnMapping &&
            typeof cloned.column === 'string' &&
            typeof columnMapping[cloned.column] === 'string'
          ) {
            cloned.column = columnMapping[cloned.column];
          }
          return cloned;
        },
      );

      try {
        const result = await apiApplyTemplate(
          template.id,
          session.sessionId,
          columnMapping,
        );
        setOperations(mappedOps);
        setPreview(result);
        setMappingState(null);
        return true;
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
            return true;
          } else {
            setTemplateError(formatApiError(err.payload, locale));
          }
        }
        return false;
      } finally {
        setApplyingTemplateId(null);
      }
    },
    [locale, session],
  );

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

  const handleExport = useCallback(
    async (confirmEmpty = false, formatOverride?: ExportFormat) => {
      if (!session) return;
      const targetFormat = formatOverride ?? exportFormat;
      setIsExporting(true);
      try {
        const { blob, fileName } = await apiExportCsv(
          session.sessionId,
          confirmEmpty,
          targetFormat,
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
    },
    [exportFormat, session],
  );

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

  const value: SheetFlowContextValue = {
    locale,
    setLocale,
    toggleLocale,
    t,
    session,
    isUploading,
    loadingSampleKey,
    uploadError,
    instruction,
    setInstruction,
    isInterpreting,
    clarificationQuestion,
    unsupportedMessage,
    isOutage,
    outageMessage,
    operations,
    preview,
    isRecalculating,
    planError,
    templates,
    isLoadingTemplates,
    applyingTemplateId,
    templateError,
    templateSuccess,
    mappingState,
    setMappingState,
    isExporting,
    exportFormat,
    setExportFormat,
    showConfirmEmpty,
    setShowConfirmEmpty,
    showPrivacyInspector,
    setShowPrivacyInspector,
    originalColumns,
    currentStep,
    canSaveTemplate,
    canExport,
    handleUploadFile,
    handleSelectSheet,
    loadSampleCsv,
    handleNewSession,
    handleInterpret,
    handleUpdateOperations,
    refreshTemplates,
    handleSaveTemplate,
    handleApplyTemplate,
    handleExport,
  };

  return (
    <SheetFlowContext.Provider value={value}>
      {children}
    </SheetFlowContext.Provider>
  );
}

export function useSheetFlow(): SheetFlowContextValue {
  const ctx = useContext(SheetFlowContext);
  if (!ctx) {
    throw new Error('useSheetFlow must be used within SheetFlowProvider');
  }
  return ctx;
}
