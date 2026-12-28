import { Logger } from '@nestjs/common';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import type { DataSourceOptions, Logger as TypeOrmLogger } from 'typeorm';
import type { AppConfig } from '../config';
import { CacheOutbox, Category, Product, Session, User } from './entities';
import { dbQueries } from '../observability/metrics';
import { InitialSchema1700000000000 } from './migrations/1700000000000-InitialSchema';
import { Users1700000000001 } from './migrations/1700000000001-Users';

class SqlLogger implements TypeOrmLogger {
  private readonly logger = new Logger('SQL');

  constructor(private readonly logSql: boolean) {}

  logQuery(query: string): void {
    dbQueries.inc();
    if (this.logSql) this.logger.log(query);
  }

  logQueryError(error: string | Error, query: string): void {
    dbQueries.inc();
    this.logger.error(`${String(error)}${this.logSql ? ` | ${query}` : ''}`);
  }

  logQuerySlow(time: number, query: string): void {
    dbQueries.inc();
    this.logger.warn(`Slow query (${time} ms)${this.logSql ? `: ${query}` : ''}`);
  }

  logSchemaBuild(message: string): void {
    if (this.logSql) this.logger.log(message);
  }

  logMigration(message: string): void {
    if (this.logSql) this.logger.log(message);
  }

  log(level: 'log' | 'info' | 'warn', message: unknown): void {
    if (!this.logSql) return;
    if (level === 'warn') this.logger.warn(String(message));
    else this.logger.log(String(message));
  }
}

export function createDataSourceOptions(config: AppConfig): DataSourceOptions {
  return {
    type: 'postgres',
    host: config.db.host,
    port: config.db.port,
    username: config.db.user,
    password: config.db.password || undefined,
    database: config.db.name,
    ssl: config.db.ssl ? { rejectUnauthorized: true } : false,
    entities: [Category, Product, CacheOutbox, User, Session],
    migrations: [InitialSchema1700000000000, Users1700000000001],
    migrationsTableName: 'schema_migrations',
    migrationsRun: config.db.migrationsRun,
    synchronize: false,
    logging: ['query'],
    logger: new SqlLogger(config.db.logSql),
    extra: {
      max: config.db.poolMax,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      statement_timeout: 10_000,
      application_name: 'redis-crud-cache-demo',
    },
  };
}

export function createTypeOrmOptions(config: AppConfig): TypeOrmModuleOptions {
  return createDataSourceOptions(config);
}
