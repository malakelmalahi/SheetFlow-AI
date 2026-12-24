import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { SessionService } from '../sessions/session.service';
import { AiService } from './ai.service';

@ApiTags('AI Interpretation')
@Controller('sessions')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly sessionService: SessionService,
  ) {}

  @Post(':sessionId/interpret')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Interpret Arabic/English instruction into a structured operation plan (0% data rows sent to LLM, F02)',
  })
  @ApiParam({ name: 'sessionId', type: String })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        instruction: {
          type: 'string',
          example:
            'استبعد الطلبات الملغاة، ثم احذف التكرار حسب رقم الطلب مع إبقاء أول ظهور، ورتّب المبلغ من الأكبر إلى الأصغر.',
        },
      },
      required: ['instruction'],
    },
  })
  interpretInstruction(
    @Param('sessionId') sessionId: string,
    @Body() body: { instruction: string },
  ) {
    const session = this.sessionService.getSession(sessionId);
    // Strictly pass ONLY instruction + columns (name & inferredType) — NEVER session.originalRows
    return this.aiService.interpretInstruction(
      body?.instruction,
      session.columns,
    );
  }
}
