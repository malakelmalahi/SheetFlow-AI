import {
  HttpStatus,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, QueryResult, QueryResultRow } from 'pg';
import { SheetFlowException } from '../common/sheetflow.exception';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool | null = null;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const databaseUrl = this.configService.get<string>('DATABASE_URL')?.trim();
    if (!databaseUrl) {
      this.logger.warn(
        'DATABASE_URL is not set; PostgreSQL template persistence is disabled.',
      );
      return;
    }

    const isLocal =
      databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1');
    const useSsl = databaseUrl.includes('sslmode=require') || !isLocal;

    this.pool = new Pool({
      connectionString: databaseUrl,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30_000,
    });

    await this.ensureSchema();
  }

  async onModuleDestroy(): Promise<void> {
    if (this.pool) {
      await this.pool.end();
      this.pool = null;
    }
  }

  isConfigured(): boolean {
    return this.pool !== null;
  }

  async query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    if (!this.pool) {
      throw new SheetFlowException(HttpStatus.SERVICE_UNAVAILABLE, {
        code: 'DATABASE_UNAVAILABLE',
        message:
          'PostgreSQL database is not configured. Set DATABASE_URL to use saved templates.',
      });
    }
    return this.pool.query<T>(text, params);
  }

  private async ensureSchema(): Promise<void> {
    await this.query(`
      CREATE EXTENSION IF NOT EXISTS pgcrypto;

      CREATE TABLE IF NOT EXISTS templates (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL UNIQUE,
        operations_json JSONB NOT NULL,
        required_columns_json JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_templates_created_at
        ON templates (created_at DESC);
    `);
  }
}
