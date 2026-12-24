import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AiModule } from './ai/ai.module';
import { CoreModule } from './core/core.module';
import { DatabaseModule } from './database/database.module';
import { SessionsController } from './sessions/sessions.controller';
import { TemplatesModule } from './templates/templates.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CoreModule,
    DatabaseModule,
    TemplatesModule,
    AiModule,
  ],
  controllers: [SessionsController],
  exports: [CoreModule],
})
export class AppModule {}
