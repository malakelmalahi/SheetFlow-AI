import { Global, Module } from '@nestjs/common';
import { CsvService } from '../csv/csv.service';
import { TabularFileService } from '../csv/tabular-file.service';
import { ComputedColumnOperation } from '../operations/computed-column.operation';
import { DeduplicateOperation } from '../operations/deduplicate.operation';
import { DeleteColumnOperation } from '../operations/delete-column.operation';
import { FillMissingOperation } from '../operations/fill-missing.operation';
import { FilterOperation } from '../operations/filter.operation';
import { FuzzyDeduplicateOperation } from '../operations/fuzzy-deduplicate.operation';
import { NormalizeContactOperation } from '../operations/normalize-contact.operation';
import { NormalizeDateOperation } from '../operations/normalize-date.operation';
import { OperationRegistry } from '../operations/operation.registry';
import { RenameColumnOperation } from '../operations/rename-column.operation';
import { SortOperation } from '../operations/sort.operation';
import { SplitMergeOperation } from '../operations/split-merge.operation';
import { TrimOperation } from '../operations/trim.operation';
import { PlanValidatorService } from '../planner/plan-validator.service';
import { SessionService } from '../sessions/session.service';

@Global()
@Module({
  providers: [
    SessionService,
    CsvService,
    TabularFileService,
    TrimOperation,
    FilterOperation,
    DeduplicateOperation,
    SortOperation,
    RenameColumnOperation,
    DeleteColumnOperation,
    NormalizeDateOperation,
    NormalizeContactOperation,
    FillMissingOperation,
    SplitMergeOperation,
    ComputedColumnOperation,
    FuzzyDeduplicateOperation,
    OperationRegistry,
    PlanValidatorService,
  ],
  exports: [
    SessionService,
    CsvService,
    TabularFileService,
    OperationRegistry,
    PlanValidatorService,
  ],
})
export class CoreModule {}
