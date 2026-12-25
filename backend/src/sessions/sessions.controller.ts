import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { Response } from 'express';
import { memoryStorage } from 'multer';
import { SheetFlowException } from '../common/sheetflow.exception';
import { ExportFormat, TabularFileService } from '../csv/tabular-file.service';
import { OperationStep } from '../operations/operation.interface';
import { PlanValidatorService } from '../planner/plan-validator.service';
import { SessionService } from './session.service';

export const MAX_CSV_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (ARCH-OQ-02)
const UPLOAD_SAMPLE_LIMIT = 20;

@ApiTags('Sessions')
@Controller('sessions')
export class SessionsController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly tabularFileService: TabularFileService,
    private readonly planValidatorService: PlanValidatorService,
  ) {}

  @Post('upload')
  @ApiOperation({ summary: 'Upload and inspect a CSV, XLSX, or JSON file (F01 / V2-BE-01)' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({ name: 'sheetName', required: false, type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        sheetName: { type: 'string' },
      },
      required: ['file'],
    },
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_CSV_FILE_SIZE_BYTES },
    }),
  )
  async uploadCsv(
    @UploadedFile() file?: Express.Multer.File,
    @Query('sheetName') querySheetName?: string,
    @Body('sheetName') bodySheetName?: string,
  ) {
    if (!file) {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'EMPTY_FILE',
        message: 'No file was uploaded.',
      });
    }

    const requestedSheet =
      (querySheetName || bodySheetName)?.trim() || undefined;
    const { columns, rows, availableSheets, selectedSheet } =
      await this.tabularFileService.parseFile(
        file.buffer,
        file.originalname || 'uploaded.csv',
        requestedSheet,
      );
    const session = this.sessionService.createSession(
      file.originalname || 'uploaded.csv',
      columns,
      rows,
    );

    return {
      sessionId: session.sessionId,
      fileName: session.fileName,
      rowCount: session.originalRows.length,
      columns: session.columns,
      sampleRows: session.originalRows.slice(0, UPLOAD_SAMPLE_LIMIT),
      ...(availableSheets ? { availableSheets, selectedSheet } : {}),
    };
  }

  @Delete(':sessionId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear temporary session memory' })
  @ApiParam({ name: 'sessionId', type: String })
  deleteSession(@Param('sessionId') sessionId: string) {
    this.sessionService.deleteSession(sessionId);
    return { cleared: true };
  }

  @Post(':sessionId/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validate operation plan and compute deterministic preview (F03, F04, F05)',
  })
  @ApiParam({ name: 'sessionId', type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        operations: { type: 'array', items: { type: 'object' } },
      },
      required: ['operations'],
    },
  })
  previewPlan(
    @Param('sessionId') sessionId: string,
    @Body() body: { operations: OperationStep[] },
  ) {
    return this.planValidatorService.validateAndExecute(
      sessionId,
      body?.operations,
    );
  }

  @Get(':sessionId/export')
  @ApiOperation({
    summary: 'Export independent CSV, XLSX, or JSON matching the last approved preview (F06 / V2-BE-02)',
  })
  @ApiParam({ name: 'sessionId', type: String })
  @ApiQuery({ name: 'confirmEmpty', required: false, type: Boolean })
  @ApiQuery({ name: 'format', required: false, enum: ['csv', 'xlsx', 'json'] })
  async exportCsv(
    @Param('sessionId') sessionId: string,
    @Query('confirmEmpty') confirmEmpty: string | undefined,
    @Query('format') formatParam: string | undefined,
    @Res() res: Response,
  ) {
    const format = ((formatParam || 'csv').toLowerCase()) as ExportFormat;
    if (format !== 'csv' && format !== 'xlsx' && format !== 'json') {
      throw new SheetFlowException(HttpStatus.BAD_REQUEST, {
        code: 'INVALID_EXPORT_FORMAT',
        message: `Unsupported export format '${formatParam}'. Supported formats are csv, xlsx, and json.`,
      });
    }

    const session = this.sessionService.getSession(sessionId);

    if (session.hasPlanError || !session.lastApprovedPreview?.valid) {
      throw new SheetFlowException(HttpStatus.UNPROCESSABLE_ENTITY, {
        code: 'PLAN_HAS_ERRORS',
        message:
          'Cannot export because the current operation plan has unresolved validation errors.',
      });
    }

    const preview = session.lastApprovedPreview;
    if (preview.finalRowCount === 0 && confirmEmpty !== 'true') {
      throw new SheetFlowException(HttpStatus.CONFLICT, {
        code: 'EMPTY_EXPORT_CONFIRMATION_REQUIRED',
        message:
          'All rows were filtered out. Pass confirmEmpty=true to export a headers-only file.',
      });
    }

    const { buffer, contentType, extension } =
      await this.tabularFileService.stringifyFile(
        preview.headers,
        preview.rows,
        format,
      );
    res.setHeader('Content-Type', contentType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="sheetflow-export.${extension}"`,
    );
    res.status(HttpStatus.OK).send(buffer);
  }
}
