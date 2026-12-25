import { GoogleGenAI } from '@google/genai';
import { HttpStatus, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SheetFlowException } from '../common/sheetflow.exception';
import { OperationStep } from '../operations/operation.interface';
import { OperationRegistry } from '../operations/operation.registry';
import { ColumnSchema } from '../sessions/session.types';

export const LLM_GATEWAY = 'LLM_GATEWAY';

export interface LlmGenerateParams {
  model: string;
  systemInstruction: string;
  userPrompt: string;
}

export interface LlmGateway {
  generateJson(params: LlmGenerateParams): Promise<string>;
}

export type InterpretResult =
  | {
      status: 'success';
      operations: OperationStep[];
    }
  | {
      status: 'needs_clarification';
      question: string;
      missingFields: string[];
    }
  | {
      status: 'unsupported';
      message: string;
    };

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

@Injectable()
export class GeminiLlmGateway implements LlmGateway {
  constructor(private readonly configService: ConfigService) {}

  async generateJson(params: LlmGenerateParams): Promise<string> {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
    if (!apiKey) {
      throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'LLM_UNAVAILABLE',
        message:
          'GEMINI_API_KEY is not configured. Your uploaded CSV remains intact in session memory so you can retry or run a saved template.',
      });
    }

    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
      model: params.model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemInstruction,
        responseMimeType: 'application/json',
        temperature: 0,
      },
    });

    if (!response?.text) {
      throw new Error('Empty response from Gemini model.');
    }

    return response.text;
  }
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly registry: OperationRegistry,
    @Inject(LLM_GATEWAY) private readonly llmGateway: LlmGateway,
  ) {}

  /**
   * Interprets an Arabic or English instruction using ONLY column names and inferred types.
   * Strictly accepts NO data rows (SEC-01: 0% data rows sent to LLM).
   */
  async interpretInstruction(
    instruction: string,
    columns: ColumnSchema[],
  ): Promise<InterpretResult> {
    const cleanInstruction =
      typeof instruction === 'string' ? instruction.trim() : '';
    if (!cleanInstruction) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_INSTRUCTION',
        message: 'Instruction text is required.',
      });
    }

    const model =
      this.configService.get<string>('GEMINI_MODEL')?.trim() ||
      DEFAULT_GEMINI_MODEL;
    const systemInstruction = this.buildSystemPrompt(columns);
    const userPrompt = `User instruction:\n${cleanInstruction}`;

    let rawJson: string;
    try {
      rawJson = await this.callLlm({
        model,
        systemInstruction,
        userPrompt,
      });
    } catch (err: unknown) {
      if (err instanceof SheetFlowException) {
        throw err;
      }
      this.logger.error(
        `LLM invocation failed: ${(err as Error)?.message ?? 'unknown error'}`,
      );
      throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'LLM_UNAVAILABLE',
        message:
          'The AI service is currently unavailable. Your uploaded CSV remains intact in session memory so you can retry or run a saved template.',
      });
    }

    return this.parseAndValidateResponse(rawJson);
  }

  private async callLlm(params: LlmGenerateParams): Promise<string> {
    return this.llmGateway.generateJson(params);
  }

  private buildSystemPrompt(columns: ColumnSchema[]): string {
    const schemaSummary = columns.map((c) => ({
      name: c.name,
      inferredType: c.inferredType,
    }));

    return [
      'You are SheetFlow AI, a strict JSON planner for tabular data cleaning (CSV, Excel, JSON).',
      'You receive ONLY the column schema (names + inferred types) and the user instruction (Arabic or English). You never see data rows.',
      '',
      'Available Columns (exact names and inferred types):',
      JSON.stringify(schemaSummary),
      '',
      'Supported Operations (ONLY these 16 operation types are allowed):',
      '1. trim: { "type": "trim", "column": "<exact_column_name>" }',
      '2. filter: { "type": "keep" | "exclude", "column": "<exact_column_name>", "value": "<string_or_number>", "operator"?: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" }',
      '3. deduplicate: { "type": "deduplicate", "column": "<exact_column_name>", "keep": "first" | "last" }',
      '4. sort: { "type": "sort_text" | "sort_numeric", "column": "<exact_column_name>", "order": "asc" | "desc" }',
      '5. rename_column: { "type": "rename_column", "column": "<exact_column_name>", "newName": "<new_column_name>" }',
      '6. delete_column: { "type": "delete_column", "column": "<exact_column_name>" }',
      '7. normalize_date: { "type": "normalize_date", "column": "<exact_column_name>", "targetFormat"?: "YYYY-MM-DD" | "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY/MM/DD" }',
      '8. normalize_phone: { "type": "normalize_phone", "column": "<exact_column_name>", "countryCode"?: "<e.g. +966>" }',
      '9. normalize_currency: { "type": "normalize_currency", "column": "<exact_column_name>" }',
      '10. fill_missing: { "type": "fill_missing", "column": "<exact_column_name>", "strategy": "value" | "drop_row", "value"?: "<replacement_when_strategy_is_value>" }',
      '11. split_column: { "type": "split_column", "column": "<exact_column_name>", "delimiter": "<separator>", "newColumns": ["<col1>", "<col2>"] }',
      '12. merge_columns: { "type": "merge_columns", "columns": ["<col1>", "<col2>"], "delimiter": "<separator>", "newColumn": "<new_column_name>" }',
      '13. computed_column: { "type": "computed_column", "newColumn": "<new_column_name>", "leftColumn": "<exact_column_name>", "operator": "+" | "-" | "*" | "/", "rightColumn"?: "<exact_column_name>", "rightValue"?: <number> }',
      '14. fuzzy_deduplicate: { "type": "fuzzy_deduplicate", "column": "<exact_column_name>", "keep"?: "first" | "last", "threshold"?: <0.0_to_1.0_default_0.85> }',
      '',
      'Rules:',
      '- Preserve the exact step order requested by the user.',
      '- Use exact column names from the schema above. If an earlier step renames a column (rename_column) or creates new columns (split_column, merge_columns, computed_column), subsequent steps may use those new column names.',
      '- Use sort_numeric for numeric columns and sort_text for text columns.',
      '- If the instruction is ambiguous (e.g., missing column name, missing "first"/"last" keep rule for deduplicate, missing sort order, or missing delimiter/newColumns for split), DO NOT GUESS. Return status "needs_clarification" with a targeted question in the user\'s language and missingFields.',
      '- If the instruction asks for anything outside the supported operations (e.g., aggregations/GROUP BY, pivot tables, joining external files, charts), return status "unsupported" with a clear message in the user\'s language.',
      '',
      'Return ONLY a single JSON object matching one of these 3 exact shapes:',
      '1) { "status": "success", "operations": [ ... ] }',
      '2) { "status": "needs_clarification", "question": "...", "missingFields": ["column", "keep"] }',
      '3) { "status": "unsupported", "message": "..." }',
    ].join('\n');
  }

  private parseAndValidateResponse(rawJson: string): InterpretResult {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawJson) as Record<string, unknown>;
    } catch {
      throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'LLM_UNAVAILABLE',
        message:
          'The AI service returned an invalid JSON response. Your uploaded CSV remains intact in session memory.',
      });
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'LLM_UNAVAILABLE',
        message: 'The AI service returned an unexpected response format.',
      });
    }

    if (parsed.status === 'needs_clarification') {
      const question =
        typeof parsed.question === 'string' && parsed.question.trim()
          ? parsed.question.trim()
          : 'Please clarify the missing parameters for your instruction.';
      const missingFields = Array.isArray(parsed.missingFields)
        ? parsed.missingFields.filter((f): f is string => typeof f === 'string')
        : [];
      return {
        status: 'needs_clarification',
        question,
        missingFields,
      };
    }

    if (parsed.status === 'unsupported') {
      const message =
        typeof parsed.message === 'string' && parsed.message.trim()
          ? parsed.message.trim()
          : 'The requested operation is outside the supported operations.';
      return {
        status: 'unsupported',
        message,
      };
    }

    if (parsed.status === 'success' && Array.isArray(parsed.operations)) {
      const operations = parsed.operations as OperationStep[];
      for (const op of operations) {
        if (
          !op ||
          typeof op !== 'object' ||
          typeof op.type !== 'string' ||
          !this.registry.getHandler(op.type)
        ) {
          return {
            status: 'unsupported',
            message: `The requested operation '${String(op?.type ?? 'unknown')}' is outside the supported operations.`,
          };
        }
      }

      return {
        status: 'success',
        operations,
      };
    }

    throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
      code: 'LLM_UNAVAILABLE',
      message: 'The AI service returned an incomplete plan structure.',
    });
  }
}
