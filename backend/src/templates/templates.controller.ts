import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import {
  ApplyTemplateDto,
  CreateTemplateDto,
  TemplatesService,
} from './templates.service';

@ApiTags('Templates')
@Controller('templates')
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get()
  @ApiOperation({ summary: 'List saved templates from PostgreSQL (F07)' })
  async listTemplates() {
    const templates = await this.templatesService.listTemplates();
    return { templates };
  }

  @Post()
  @ApiOperation({
    summary: 'Save active operations as a reusable template (0% file data)',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        name: { type: 'string', example: 'تنظيف طلبات المتجر الأسبوعي' },
        operations: { type: 'array', items: { type: 'object' } },
        requiredColumns: { type: 'array', items: { type: 'string' } },
      },
      required: ['name', 'operations'],
    },
  })
  createTemplate(@Body() body: CreateTemplateDto) {
    return this.templatesService.createTemplate(body);
  }

  @Post(':templateId/apply')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Apply a saved template to an active session without calling the LLM (F07)',
  })
  @ApiParam({ name: 'templateId', type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        sessionId: { type: 'string', example: 'sess_abc123' },
        columnMapping: {
          type: 'object',
          additionalProperties: { type: 'string' },
        },
      },
      required: ['sessionId'],
    },
  })
  applyTemplate(
    @Param('templateId') templateId: string,
    @Body() body: ApplyTemplateDto,
  ) {
    return this.templatesService.applyTemplate(templateId, body);
  }
}
