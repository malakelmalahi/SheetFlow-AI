import { HttpStatus, Injectable } from '@nestjs/common';
import { SheetFlowException } from '../common/sheetflow.exception';
import { DatabaseService } from '../database/database.service';
import { OperationStep } from '../operations/operation.interface';
import { OperationRegistry } from '../operations/operation.registry';
import {
  PlanValidatorService,
  PreviewResult,
} from '../planner/plan-validator.service';
import { SessionService } from '../sessions/session.service';

export interface TemplateRecord {
  id: string;
  name: string;
  operations_json: OperationStep[];
  required_columns_json: string[];
  created_at: string;
}

export interface CreateTemplateDto {
  name: string;
  operations: OperationStep[];
  requiredColumns?: string[];
}

export interface ApplyTemplateDto {
  sessionId: string;
  columnMapping?: Record<string, string>;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class TemplatesService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly registry: OperationRegistry,
    private readonly sessionService: SessionService,
    private readonly planValidatorService: PlanValidatorService,
  ) {}

  async listTemplates(): Promise<TemplateRecord[]> {
    const result = await this.databaseService.query<TemplateRecord>(
      `SELECT id, name, operations_json, required_columns_json, created_at
       FROM templates
       ORDER BY created_at DESC`,
    );
    return result.rows;
  }

  async createTemplate(dto: CreateTemplateDto): Promise<TemplateRecord> {
    const name = typeof dto?.name === 'string' ? dto.name.trim() : '';
    if (!name || name.length > 255) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_TEMPLATE_NAME',
        message: 'Template name must be a non-empty string (max 255 characters).',
      });
    }

    if (!Array.isArray(dto?.operations) || dto.operations.length === 0) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_TEMPLATE_OPERATIONS',
        message: 'Template must include at least one operation.',
      });
    }

    this.validateOperationsAllowlist(dto.operations);

    const requiredColumns = this.resolveRequiredColumns(
      dto.operations,
      dto.requiredColumns,
    );

    try {
      const result = await this.databaseService.query<TemplateRecord>(
        `INSERT INTO templates (name, operations_json, required_columns_json)
         VALUES ($1, $2::jsonb, $3::jsonb)
         RETURNING id, name, operations_json, required_columns_json, created_at`,
        [
          name,
          JSON.stringify(dto.operations),
          JSON.stringify(requiredColumns),
        ],
      );
      return result.rows[0];
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      if (pgErr?.code === '23505') {
        throw new SheetFlowException(HttpStatus.CONFLICT, {
          code: 'TEMPLATE_NAME_EXISTS',
          message: `A template named '${name}' already exists.`,
        });
      }
      throw err;
    }
  }

  /**
   * Applies a saved template to an active session without invoking the Language Model (0 LLM calls).
   */
  async applyTemplate(
    templateId: string,
    dto: ApplyTemplateDto,
  ): Promise<PreviewResult> {
    if (!UUID_REGEX.test(templateId)) {
      throw new SheetFlowException(HttpStatus.NOT_FOUND, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template '${templateId}' was not found.`,
      });
    }

    const sessionId =
      typeof dto?.sessionId === 'string' ? dto.sessionId.trim() : '';
    if (!sessionId) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_SESSION_ID',
        message: 'sessionId is required to apply a template.',
      });
    }

    const templateResult = await this.databaseService.query<TemplateRecord>(
      `SELECT id, name, operations_json, required_columns_json, created_at
       FROM templates
       WHERE id = $1`,
      [templateId],
    );

    const template = templateResult.rows[0];
    if (!template) {
      throw new SheetFlowException(HttpStatus.NOT_FOUND, {
        code: 'TEMPLATE_NOT_FOUND',
        message: `Template '${templateId}' was not found.`,
      });
    }

    const session = this.sessionService.getSession(sessionId);
    const availableColumns = session.columns.map((c) => c.name);
    const availableSet = new Set(availableColumns);
    const mapping = dto.columnMapping ?? {};

    const requiredColumns = this.normalizeRequiredColumns(
      template.required_columns_json,
    );

    const missingColumns: string[] = [];
    for (const reqCol of requiredColumns) {
      if (availableSet.has(reqCol)) {
        continue;
      }
      const mappedTarget = mapping[reqCol];
      if (typeof mappedTarget === 'string' && availableSet.has(mappedTarget)) {
        continue;
      }
      missingColumns.push(reqCol);
    }

    if (missingColumns.length > 0) {
      throw new SheetFlowException(HttpStatus.CONFLICT, {
        code: 'COLUMN_MAPPING_REQUIRED',
        message: `Template '${template.name}' requires columns that are missing from the uploaded CSV: ${missingColumns.join(', ')}.`,
        missingColumns,
        availableColumns,
      });
    }

    // Clone operations and apply session-only columnMapping without mutating saved template
    const mappedOperations: OperationStep[] = template.operations_json.map(
      (step) => {
        const cloned: OperationStep = { ...step };
        if (
          typeof cloned.column === 'string' &&
          typeof mapping[cloned.column] === 'string'
        ) {
          cloned.column = mapping[cloned.column];
        }
        return cloned;
      },
    );

    return this.planValidatorService.validateAndExecute(
      sessionId,
      mappedOperations,
    );
  }

  private validateOperationsAllowlist(operations: OperationStep[]): void {
    for (let i = 0; i < operations.length; i++) {
      const op = operations[i];
      if (!op || typeof op !== 'object' || typeof op.type !== 'string') {
        throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
          code: 'UNSUPPORTED_OPERATION',
          message: `Step ${i + 1} has an invalid or missing operation type.`,
          stepIndex: i,
        });
      }
      if (!this.registry.getHandler(op.type)) {
        throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
          code: 'UNSUPPORTED_OPERATION',
          message: `Operation '${op.type}' at step ${i + 1} is outside the 6 supported operations.`,
          stepIndex: i,
        });
      }
    }
  }

  private resolveRequiredColumns(
    operations: OperationStep[],
    explicit?: string[],
  ): string[] {
    if (Array.isArray(explicit)) {
      const cleaned = explicit
        .filter((c): c is string => typeof c === 'string' && c.trim() !== '')
        .map((c) => c.trim());
      return Array.from(new Set(cleaned));
    }

    const required = new Set<string>();
    const createdByRename = new Set<string>();

    for (const op of operations) {
      if (op.enabled === false) {
        continue;
      }
      if (typeof op.column === 'string' && op.column.trim() !== '') {
        if (!createdByRename.has(op.column)) {
          required.add(op.column);
        }
      }
      if (
        op.type === 'rename_column' &&
        typeof op.newName === 'string' &&
        op.newName.trim() !== ''
      ) {
        createdByRename.add(op.newName.trim());
      }
    }

    return Array.from(required);
  }

  private normalizeRequiredColumns(raw: unknown): string[] {
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .map((item) => {
        if (typeof item === 'string') return item;
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as { name?: unknown }).name === 'string'
        ) {
          return (item as { name: string }).name;
        }
        return '';
      })
      .filter((col) => col.trim() !== '');
  }
}
