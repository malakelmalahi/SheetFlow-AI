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
      'You are SheetFlow AI, a strict JSON planner for tabular CSV cleaning.',
      'You receive ONLY the column schema (names + inferred types) and the user instruction (Arabic or English). You never see data rows.',
      '',
      'Available CSV Columns (exact names and inferred types):',
      JSON.stringify(schemaSummary),
      '',
      'Supported Operations (ONLY these 6 logical operations / 8 type strings are allowed):',
      '1. trim: { "type": "trim", "column": "<exact_column_name>" }',
      '2. filter: { "type": "keep" | "exclude", "column": "<exact_column_name>", "value": "<string_or_number>", "operator"?: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" }',
      '3. deduplicate: { "type": "deduplicate", "column": "<exact_column_name>", "keep": "first" | "last" }',
      '4. sort: { "type": "sort_text" | "sort_numeric", "column": "<exact_column_name>", "order": "asc" | "desc" }',
      '5. rename_column: { "type": "rename_column", "column": "<exact_column_name>", "newName": "<new_column_name>" }',
      '6. delete_column: { "type": "delete_column", "column": "<exact_column_name>" }',
      '',
      'Rules:',
      '- Preserve the exact step order requested by the user.',
      '- Use exact column names from the schema above. If an earlier step renames a column, subsequent steps must use the newName.',
      '- Use sort_numeric for numeric columns and sort_text for text columns.',
      '- If the instruction is ambiguous (e.g., missing column name, missing "first"/"last" keep rule for deduplicate, or missing sort order), DO NOT GUESS. Return status "needs_clarification" with a targeted question in the user\'s language and missingFields.',
      '- If the instruction asks for anything outside the 6 supported operations (e.g., formulas, aggregations, pivot tables, joining files, charts, splitting/merging columns), return status "unsupported" with a clear message in the user\'s language.',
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
          : 'The requested operation is outside the 6 supported MVP operations.';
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
            message: `The requested operation '${String(op?.type ?? 'unknown')}' is outside the 6 supported MVP operations.`,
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
