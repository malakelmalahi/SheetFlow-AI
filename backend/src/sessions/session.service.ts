import { HttpStatus, Injectable, OnModuleDestroy } from '@nestjs/common';
import { randomBytes } from 'crypto';
import { SheetFlowException } from '../common/sheetflow.exception';
import { ColumnSchema, PreviewSnapshot, SessionState } from './session.types';

const DEFAULT_SESSION_TTL_MS = 60 * 60 * 1000; // 1 hour

@Injectable()
export class SessionService implements OnModuleDestroy {
  private readonly sessions = new Map<string, SessionState>();
  private readonly cleanupInterval: NodeJS.Timeout;

  constructor() {
    this.cleanupInterval = setInterval(() => this.pruneExpiredSessions(), 5 * 60 * 1000);
    this.cleanupInterval.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupInterval);
    this.sessions.clear();
  }

  createSession(
    fileName: string,
    columns: ColumnSchema[],
    rows: Record<string, string>[],
  ): SessionState {
    const sessionId = `sess_${randomBytes(8).toString('hex')}`;
    const now = Date.now();
    const frozenOriginalRows = rows.map((row) => ({ ...row }));
    const initialHeaders = columns.map((c) => c.name);

    const state: SessionState = {
      sessionId,
      fileName,
      columns: columns.map((c) => ({ ...c })),
      originalRows: frozenOriginalRows,
      lastApprovedPreview: {
        headers: initialHeaders,
        rows: frozenOriginalRows.map((row) => ({ ...row })),
        valid: true,
        finalRowCount: frozenOriginalRows.length,
      },
      hasPlanError: false,
      createdAt: now,
      lastAccessedAt: now,
    };

    this.sessions.set(sessionId, state);
    return state;
  }

  getSession(sessionId: string): SessionState {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new SheetFlowException(HttpStatus.NOT_FOUND, {
        code: 'SESSION_NOT_FOUND',
        message: `Session '${sessionId}' was not found or has expired.`,
      });
    }
    session.lastAccessedAt = Date.now();
    return session;
  }

  /**
   * Returns a deep clone of original rows so callers can never mutate original session data.
   */
  cloneOriginalData(sessionId: string): {
    headers: string[];
    rows: Record<string, string>[];
  } {
    const session = this.getSession(sessionId);
    return {
      headers: session.columns.map((c) => c.name),
      rows: session.originalRows.map((row) => ({ ...row })),
    };
  }

  setApprovedPreview(sessionId: string, preview: PreviewSnapshot): void {
    const session = this.getSession(sessionId);
    session.lastApprovedPreview = {
      headers: [...preview.headers],
      rows: preview.rows.map((row) => ({ ...row })),
      valid: preview.valid,
      finalRowCount: preview.finalRowCount,
    };
    session.hasPlanError = false;
  }

  markPlanInvalid(sessionId: string): void {
    const session = this.getSession(sessionId);
    session.hasPlanError = true;
    session.lastApprovedPreview = null;
  }

  deleteSession(sessionId: string): boolean {
    const existed = this.sessions.delete(sessionId);
    if (!existed) {
      throw new SheetFlowException(HttpStatus.NOT_FOUND, {
        code: 'SESSION_NOT_FOUND',
        message: `Session '${sessionId}' was not found or has already been cleared.`,
      });
    }
    return true;
  }

  private pruneExpiredSessions(): void {
    const cutoff = Date.now() - DEFAULT_SESSION_TTL_MS;
    for (const [id, session] of this.sessions.entries()) {
      if (session.lastAccessedAt < cutoff) {
        this.sessions.delete(id);
      }
    }
  }
}
