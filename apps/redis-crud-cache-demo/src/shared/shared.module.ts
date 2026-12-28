import { DynamicModule, Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuard } from './auth/auth.guard';
import { AuthService } from './auth/auth.service';
import { APP_CONFIG, loadConfig, OUTBOX_WORKER } from './config';
import { CacheService } from './cache/cache.service';
import { CatalogService } from './catalog/catalog.service';
import { CacheOutbox, Category, Product, Session, User } from './database/entities';
import { ObservabilityController } from './observability/observability.controller';
import { OutboxService } from './outbox/outbox.service';

@Global()
@Module({})
export class SharedModule {
  static forRoot(options: { outboxWorker: boolean }): DynamicModule {
    return {
      module: SharedModule,
      imports: [TypeOrmModule.forFeature([Product, Category, CacheOutbox, User, Session])],
      controllers: [ObservabilityController],
      providers: [
        { provide: APP_CONFIG, useFactory: () => loadConfig() },
        { provide: OUTBOX_WORKER, useValue: options.outboxWorker },
        CacheService,
        OutboxService,
        CatalogService,
        AuthService,
        AuthGuard,
      ],
      exports: [
        APP_CONFIG,
        CacheService,
        OutboxService,
        CatalogService,
        AuthService,
        AuthGuard,
      ],
    };
  }
}
