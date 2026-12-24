import { Module } from '@nestjs/common';
import { CsvService } from './csv/csv.service';
import { DeduplicateOperation } from './operations/deduplicate.operation';
import { DeleteColumnOperation } from './operations/delete-column.operation';
import { FilterOperation } from './operations/filter.operation';
import { OperationRegistry } from './operations/operation.registry';
import { RenameColumnOperation } from './operations/rename-column.operation';
import { SortOperation } from './operations/sort.operation';
import { TrimOperation } from './operations/trim.operation';
import { PlanValidatorService } from './planner/plan-validator.service';
import { SessionService } from './sessions/session.service';
import { SessionsController } from './sessions/sessions.controller';

@Module({
  controllers: [SessionsController],
  providers: [
    SessionService,
    CsvService,
    TrimOperation,
    FilterOperation,
    DeduplicateOperation,
    SortOperation,
    RenameColumnOperation,
    DeleteColumnOperation,
    OperationRegistry,
    PlanValidatorService,
  ],
  exports: [SessionService, CsvService, OperationRegistry, PlanValidatorService],
})
export class AppModule {}
