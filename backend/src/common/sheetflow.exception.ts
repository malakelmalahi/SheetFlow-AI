import { HttpException, HttpStatus } from '@nestjs/common';

export interface SheetFlowErrorPayload {
  code: string;
  message: string;
  stepIndex?: number;
  column?: string;
  offendingValues?: Array<{ rowIndex: number; value: string }>;
  missingColumns?: string[];
  availableColumns?: string[];
}

/**
 * Standardized API exception matching docs/api.md error format without leaking stack traces.
 */
export class SheetFlowException extends HttpException {
  constructor(
    status: HttpStatus,
    payload: SheetFlowErrorPayload,
  ) {
    super({ error: payload }, status);
  }
}
