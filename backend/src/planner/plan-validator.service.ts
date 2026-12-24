import { HttpStatus, Injectable } from '@nestjs/common';
import { SheetFlowException } from '../common/sheetflow.exception';
import { OperationStep } from '../operations/operation.interface';
import { OperationRegistry } from '../operations/operation.registry';
import { SessionService } from '../sessions/session.service';

export interface StepExecutionMetric {
  stepIndex: number;
  type: string;
  enabled: boolean;
  remainingRows: number;
  excludedRows: number;
  modifiedValues: number;
}

export interface PreviewResult {
  valid: boolean;
  originalRowCount: number;
  finalRowCount: number;
  allRowsFilteredWarning: boolean;
  columns: string[];
  steps: StepExecutionMetric[];
  beforeSample: Record<string, string>[];
  afterSample: Record<string, string>[];
}

const SAMPLE_LIMIT = 20;

@Injectable()
export class PlanValidatorService {
  constructor(
    private readonly registry: OperationRegistry,
    private readonly sessionService: SessionService,
  ) {}

  validateAndExecute(
    sessionId: string,
    operations: OperationStep[],
  ): PreviewResult {
    if (!Array.isArray(operations)) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_PLAN',
        message: 'Operations plan must be an array.',
      });
    }

    const { headers, rows } = this.sessionService.cloneOriginalData(sessionId);
    const originalRowCount = rows.length;
    const beforeSample = rows.slice(0, SAMPLE_LIMIT).map((r) => ({ ...r }));

    let currentColumns = [...headers];
    let currentRows = rows;
    const steps: StepExecutionMetric[] = [];

    for (let stepIndex = 0; stepIndex < operations.length; stepIndex++) {
      const op = operations[stepIndex];

      if (!op || typeof op !== 'object' || typeof op.type !== 'string') {
        this.sessionService.markPlanInvalid(sessionId);
        throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
          code: 'UNSUPPORTED_OPERATION',
          message: `Step ${stepIndex + 1} has an invalid or missing operation type.`,
          stepIndex,
        });
      }

      const handler = this.registry.getHandler(op.type);
      if (!handler) {
        this.sessionService.markPlanInvalid(sessionId);
        throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
          code: 'UNSUPPORTED_OPERATION',
          message: `Operation '${op.type}' at step ${stepIndex + 1} is outside the 6 supported operations.`,
          stepIndex,
        });
      }

      if (op.enabled === false) {
        steps.push({
          stepIndex,
          type: op.type,
          enabled: false,
          remainingRows: currentRows.length,
          excludedRows: 0,
          modifiedValues: 0,
        });
        continue;
      }

      const validationIssue = handler.validate(op, currentColumns, currentRows);
      if (validationIssue) {
        this.sessionService.markPlanInvalid(sessionId);
        throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
          code: validationIssue.code,
          message: validationIssue.message,
          stepIndex,
          ...(validationIssue.column ? { column: validationIssue.column } : {}),
          ...(validationIssue.offendingValues
            ? { offendingValues: validationIssue.offendingValues }
            : {}),
        });
      }

      const execResult = handler.execute(op, currentColumns, currentRows);
      currentColumns = execResult.columns;
      currentRows = execResult.rows;

      steps.push({
        stepIndex,
        type: op.type,
        enabled: true,
        remainingRows: currentRows.length,
        excludedRows: execResult.excludedRows,
        modifiedValues: execResult.modifiedValues,
      });
    }

    this.sessionService.setApprovedPreview(sessionId, {
      headers: currentColumns,
      rows: currentRows,
      valid: true,
      finalRowCount: currentRows.length,
    });

    return {
      valid: true,
      originalRowCount,
      finalRowCount: currentRows.length,
      allRowsFilteredWarning: currentRows.length === 0,
      columns: currentColumns,
      steps,
      beforeSample,
      afterSample: currentRows.slice(0, SAMPLE_LIMIT).map((r) => ({ ...r })),
    };
  }
}
