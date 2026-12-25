import { Injectable } from '@nestjs/common';
import { ComputedColumnOperation } from './computed-column.operation';
import { DeduplicateOperation } from './deduplicate.operation';
import { DeleteColumnOperation } from './delete-column.operation';
import { FillMissingOperation } from './fill-missing.operation';
import { FilterOperation } from './filter.operation';
import { FuzzyDeduplicateOperation } from './fuzzy-deduplicate.operation';
import { NormalizeContactOperation } from './normalize-contact.operation';
import { NormalizeDateOperation } from './normalize-date.operation';
import { OperationHandler } from './operation.interface';
import { RenameColumnOperation } from './rename-column.operation';
import { SortOperation } from './sort.operation';
import { SplitMergeOperation } from './split-merge.operation';
import { TrimOperation } from './trim.operation';

@Injectable()
export class OperationRegistry {
  private readonly handlers = new Map<string, OperationHandler>();

  constructor(
    trimOp: TrimOperation,
    filterOp: FilterOperation,
    deduplicateOp: DeduplicateOperation,
    sortOp: SortOperation,
    renameOp: RenameColumnOperation,
    deleteOp: DeleteColumnOperation,
    normalizeDateOp: NormalizeDateOperation,
    normalizeContactOp: NormalizeContactOperation,
    fillMissingOp: FillMissingOperation,
    splitMergeOp: SplitMergeOperation,
    computedColumnOp: ComputedColumnOperation,
    fuzzyDeduplicateOp: FuzzyDeduplicateOperation,
  ) {
    this.register(trimOp);
    this.register(filterOp);
    this.register(deduplicateOp);
    this.register(sortOp);
    this.register(renameOp);
    this.register(deleteOp);
    this.register(normalizeDateOp);
    this.register(normalizeContactOp);
    this.register(fillMissingOp);
    this.register(splitMergeOp);
    this.register(computedColumnOp);
    this.register(fuzzyDeduplicateOp);
  }

  register(handler: OperationHandler): void {
    for (const type of handler.supportedTypes) {
      this.handlers.set(type, handler);
    }
  }

  getHandler(type: string): OperationHandler | undefined {
    return this.handlers.get(type);
  }

  getSupportedTypes(): string[] {
    return Array.from(this.handlers.keys());
  }
}
