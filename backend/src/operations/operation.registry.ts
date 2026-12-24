import { Injectable } from '@nestjs/common';
import { OperationHandler } from './operation.interface';
import { TrimOperation } from './trim.operation';
import { FilterOperation } from './filter.operation';
import { DeduplicateOperation } from './deduplicate.operation';
import { SortOperation } from './sort.operation';
import { RenameColumnOperation } from './rename-column.operation';
import { DeleteColumnOperation } from './delete-column.operation';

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
  ) {
    this.register(trimOp);
    this.register(filterOp);
    this.register(deduplicateOp);
    this.register(sortOp);
    this.register(renameOp);
    this.register(deleteOp);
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
