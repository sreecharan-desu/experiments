import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import type { AppConfig, CacheScope } from '../config';
import { APP_CONFIG, OUTBOX_WORKER } from '../config';
import { CacheService } from '../cache/cache.service';
import { CacheOutbox } from '../database/entities';
import { outboxEvents } from '../observability/metrics';

/**
 * Durable invalidation.
 *
 * The write transaction inserts a row with the cache scope. After commit the
 * API calls deliver() for low latency. If Redis is down, the background poller
 * retries until the row is marked published. Bumping a version twice is safe.
 */
@Injectable()
export class OutboxService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OutboxService.name);
  private readonly workerEnabled: boolean;
  private readonly pollIntervalMs: number;
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    @Inject(APP_CONFIG) config: AppConfig,
    @Inject(OUTBOX_WORKER) worker: boolean,
    private readonly dataSource: DataSource,
    private readonly cache: CacheService,
    @InjectRepository(CacheOutbox)
    private readonly outbox: Repository<CacheOutbox>,
  ) {
    this.workerEnabled = worker && config.outbox.enabled;
    this.pollIntervalMs = config.outbox.pollIntervalMs;
  }

  onModuleInit(): void {
    if (!this.workerEnabled) return;
    this.timer = setInterval(() => void this.poll(), this.pollIntervalMs);
    this.timer.unref();
    void this.poll();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  enqueue(manager: EntityManager, scope: CacheScope): Promise<CacheOutbox> {
    const repository = manager.getRepository(CacheOutbox);
    return repository.save(
      repository.create({
        scope,
        publishedAt: null,
        attempts: 0,
        lastError: null,
      }),
    );
  }

  /** Fast path. Failure is logged; the poller is the recovery path. */
  async deliverSafely(event: CacheOutbox): Promise<void> {
    try {
      await this.cache.bumpVersion(event.scope);
      await this.cache
        .publish({ scope: event.scope, at: Date.now() })
        .catch((error) => {
          this.logger.warn(
            `Invalidation published to Redis but Pub/Sub notify failed for ${event.id}: ${message(error)}`,
          );
        });
      await this.outbox.update(event.id, {
        publishedAt: new Date(),
        attempts: event.attempts + 1,
        lastError: null,
      });
      outboxEvents.inc({ status: 'published' });
    } catch (error) {
      outboxEvents.inc({ status: 'failed' });
      await this.outbox
        .update(event.id, {
          attempts: event.attempts + 1,
          lastError: message(error).slice(0, 1000),
        })
        .catch((updateError) => {
          this.logger.error(
            `Could not record outbox failure ${event.id}: ${message(updateError)}`,
          );
        });
      this.logger.warn(
        `Immediate invalidation ${event.id} failed; poller will retry: ${message(error)}`,
      );
    }
  }

  /**
   * Public so tests and an operational replay can drain the queue directly.
   * SKIP LOCKED makes it safe to run this worker in more than one replica.
   */
  async poll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      await this.dataSource.transaction(async (manager) => {
        const repository = manager.getRepository(CacheOutbox);
        const events = await repository
          .createQueryBuilder('event')
          .where('event.publishedAt IS NULL')
          .orderBy('event.id', 'ASC')
          .limit(50)
          .setLock('pessimistic_write')
          .setOnLocked('skip_locked')
          .getMany();

        for (const event of events) {
          await this.cache.bumpVersion(event.scope);
          await this.cache
            .publish({ scope: event.scope, at: Date.now() })
            .catch((error) => {
              this.logger.warn(
                `Pub/Sub notify failed for ${event.id}: ${message(error)}`,
              );
            });
          event.publishedAt = new Date();
          event.attempts += 1;
          event.lastError = null;
          await repository.save(event);
          outboxEvents.inc({ status: 'published' });
        }
      });
    } catch (error) {
      outboxEvents.inc({ status: 'failed' });
      this.logger.warn(`Outbox poll failed; retrying: ${message(error)}`);
    } finally {
      this.running = false;
    }
  }
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
