import {
  CreateTemplatePayload,
  ExportFormat,
  InterpretResponse,
  OperationStep,
  PreviewResult,
  SheetFlowApiErrorPayload,
  TemplateRecord,
  UploadSessionResponse,
} from './types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api'
).replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly payload: SheetFlowApiErrorPayload;

  constructor(status: number, payload: SheetFlowApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data = await response.json();
    if (data && typeof data === 'object' && data.error) {
      return new ApiError(response.status, data.error as SheetFlowApiErrorPayload);
    }
    if (data && typeof data === 'object' && typeof data.message === 'string') {
      return new ApiError(response.status, {
        code: data.code || `HTTP_${response.status}`,
        message: data.message,
      });
    }
  } catch {
    // Non-JSON error body
  }

  return new ApiError(response.status, {
    code: `HTTP_${response.status}`,
    message: response.statusText || 'Unexpected server error',
  });
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the SheetFlow AI server.',
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

export async function uploadCsv(
  file: File,
  sheetName?: string,
): Promise<UploadSessionResponse> {
  const formData = new FormData();
  formData.append('file', file);
  if (sheetName) {
    formData.append('sheetName', sheetName);
  }
  const query = sheetName ? `?sheetName=${encodeURIComponent(sheetName)}` : '';
  return requestJson<UploadSessionResponse>(`/sessions/upload${query}`, {
    method: 'POST',
    body: formData,
  });
}

export async function deleteSession(
  sessionId: string,
): Promise<{ cleared: boolean }> {
  return requestJson<{ cleared: boolean }>(
    `/sessions/${encodeURIComponent(sessionId)}`,
    { method: 'DELETE' },
  );
}

export async function interpretInstruction(
  sessionId: string,
  instruction: string,
): Promise<InterpretResponse> {
  return requestJson<InterpretResponse>(
    `/sessions/${encodeURIComponent(sessionId)}/interpret`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ instruction }),
    },
  );
}

export async function previewPlan(
  sessionId: string,
  operations: OperationStep[],
): Promise<PreviewResult> {
  return requestJson<PreviewResult>(
    `/sessions/${encodeURIComponent(sessionId)}/preview`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ operations }),
    },
  );
}

export async function exportCsv(
  sessionId: string,
  confirmEmpty = false,
  format: ExportFormat = 'csv',
): Promise<{ blob: Blob; fileName: string }> {
  const params = new URLSearchParams();
  if (confirmEmpty) params.set('confirmEmpty', 'true');
  if (format && format !== 'csv') params.set('format', format);
  const query = params.toString() ? `?${params.toString()}` : '';
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE_URL}/sessions/${encodeURIComponent(sessionId)}/export${query}`,
      { method: 'GET' },
    );
  } catch {
    throw new ApiError(0, {
      code: 'NETWORK_ERROR',
      message: 'Unable to reach the SheetFlow AI server.',
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^";]+)"?/i);
  const fileName = match?.[1] || `sheetflow-export.${format}`;
  return { blob, fileName };
}

export async function listTemplates(): Promise<TemplateRecord[]> {
  const data = await requestJson<
    TemplateRecord[] | { templates: TemplateRecord[] }
  >('/templates', {
    method: 'GET',
    cache: 'no-store',
  });
  return Array.isArray(data) ? data : data.templates ?? [];
}

export async function createTemplate(
  payload: CreateTemplatePayload,
): Promise<TemplateRecord> {
  return requestJson<TemplateRecord>('/templates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function applyTemplate(
  templateId: string,
  sessionId: string,
  columnMapping?: Record<string, string>,
): Promise<PreviewResult> {
  return requestJson<PreviewResult>(
    `/templates/${encodeURIComponent(templateId)}/apply`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        ...(columnMapping ? { columnMapping } : {}),
      }),
    },
  );
}
