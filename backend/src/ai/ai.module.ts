import { Module } from '@nestjs/common';
import { AiController } from './ai.controller';
import { AiService, GeminiLlmGateway, LLM_GATEWAY } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [
    AiService,
    {
      provide: LLM_GATEWAY,
      useClass: GeminiLlmGateway,
    },
  ],
  exports: [AiService],
})
export class AiModule {}
