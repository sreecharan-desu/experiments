import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';
import type { AppConfig, CacheScope } from '../config';
import { APP_CONFIG } from '../config';
import { versionKey } from './cache.keys';
import {
  cacheCoalesced,
  cacheErrors,
  cacheLocalClears,
  cacheRequests,
} from '../observability/metrics';

const VERSION_TTL_SECONDS = 7 * 24 * 60 * 60;

interface LocalEntry {
  value: string;
  expiresAt: number;
}

/**
 * Cache-aside wrapper around Redis, with an optional short-lived in-process
 * layer. Redis Pub/Sub clears the in-process layer after a write; it is a
 * notification, not a durable queue, so the Redis version counter remains the
 * source of cache truth.
 */
@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly redis: Redis | null;
  private readonly subscriber: Redis | null;
  private readonly local = new Map<string, LocalEntry>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  private subscribeTimer?: NodeJS.Timeout;

  private readonly enabled: boolean;
  private readonly singleFlight: boolean;
  private readonly localEnabled: boolean;
  private readonly localTtlMs: number;
  private readonly prefix: string;
  private readonly channel: string;

  constructor(@Inject(APP_CONFIG) config: AppConfig) {
    this.enabled = config.cache.enabled;
    this.singleFlight = config.cache.singleFlight;
    this.localEnabled = config.cache.localEnabled;
    this.localTtlMs = config.cache.localTtlMs;
    this.prefix = config.redis.prefix;
    this.channel = `${config.redis.prefix}:cache-invalidation`;

    this.redis = this.enabled
      ? new Redis({
          host: config.redis.host,
          port: config.redis.port,
          password: config.redis.password || undefined,
          db: config.redis.db,
          tls: config.redis.tls ? {} : undefined,
          connectTimeout: config.redis.connectTimeoutMs,
          maxRetriesPerRequest: config.redis.maxRetries,
          enableOfflineQueue: false,
          retryStrategy: (times) => Math.min(times * 200, 2000),
        })
      : null;

    this.redis?.on('error', (error) => {
      this.logger.warn(`Redis connection error: ${error.message}`);
    });

    this.subscriber =
      this.enabled && this.localEnabled
        ? new Redis({
            host: config.redis.host,
            port: config.redis.port,
            password: config.redis.password || undefined,
            db: config.redis.db,
            tls: config.redis.tls ? {} : undefined,
            connectTimeout: config.redis.connectTimeoutMs,
            maxRetriesPerRequest: null,
            enableOfflineQueue: true,
            retryStrategy: (times) => Math.min(times * 200, 2000),
          })
        : null;

    this.subscriber?.on('error', (error) => {
      this.logger.warn(`Redis subscriber error: ${error.message}`);
    });
    this.subscriber?.on('message', (_channel, _raw) => {
      this.clearLocal('pubsub');
    });
  }

  async onModuleInit(): Promise<void> {
    if (!this.subscriber) return;
    await this.ensureSubscribed();
  }

  onModuleDestroy(): void {
    if (this.subscribeTimer) clearTimeout(this.subscribeTimer);
    this.redis?.disconnect();
    this.subscriber?.disconnect();
  }

  async get<T>(key: string): Promise<T | undefined> {
    if (!this.enabled) return undefined;

    if (this.localEnabled) {
      const entry = this.local.get(key);
      if (entry && entry.expiresAt > Date.now()) return JSON.parse(entry.value) as T;
      if (entry) this.local.delete(key);
    }

    if (!this.redis) return undefined;
    try {
      const raw = await this.redis.get(key);
      if (raw === null) {
        cacheRequests.inc({ result: 'miss' });
        return undefined;
      }
      cacheRequests.inc({ result: 'hit' });
      if (this.localEnabled) this.setLocal(key, raw);
      return JSON.parse(raw) as T;
    } catch (error) {
      cacheRequests.inc({ result: 'error' });
      cacheErrors.inc({ operation: 'get' });
      this.logger.warn(`Cache read failed for ${key}: ${message(error)}`);
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (!this.enabled) return;
    if (this.redis) {
      try {
        await this.redis.set(
          key,
          JSON.stringify(value),
          'EX',
          Math.max(1, Math.trunc(ttlSeconds)),
        );
      } catch (error) {
        cacheErrors.inc({ operation: 'set' });
        this.logger.warn(`Cache write failed for ${key}: ${message(error)}`);
      }
    }
    if (this.localEnabled) {
      this.setLocal(key, JSON.stringify(value));
    }
  }

  async getOrLoad<T>(
    key: string,
    ttlSeconds: number,
    loader: () => Promise<T>,
    negativeTtlSeconds = ttlSeconds,
  ): Promise<T> {
    if (!this.singleFlight) {
      const value = await loader();
      if (value !== undefined) {
        const ttl = value === null ? negativeTtlSeconds : ttlSeconds;
        await this.set(key, value, ttl);
      }
      return value;
    }

    const existing = this.inflight.get(key);
    if (existing) {
      cacheCoalesced.inc();
      return existing as Promise<T>;
    }

    const promise = (async (): Promise<T> => {
      const cached = await this.get<T>(key);
      if (cached !== undefined) return cached;

      const value = await loader();
      if (value !== undefined) {
        const ttl = value === null ? negativeTtlSeconds : ttlSeconds;
        await this.set(key, value, ttl);
      }
      return value;
    })();

    this.inflight.set(key, promise);
    try {
      return await promise;
    } finally {
      if (this.inflight.get(key) === promise) this.inflight.delete(key);
    }
  }

  async getVersion(scope: CacheScope): Promise<number> {
    const [version] = await this.getVersions([scope]);
    return version;
  }

  async getVersions(scopes: CacheScope[]): Promise<number[]> {
    if (!this.redis || scopes.length === 0) return scopes.map(() => 1);
    try {
      const values = await this.redis.mget(
        ...scopes.map((scope) => versionKey(this.prefix, scope)),
      );
      return values.map(parseVersion);
    } catch (error) {
      cacheErrors.inc({ operation: 'mget' });
      this.logger.warn(`Cache version read failed: ${message(error)}`);
      return scopes.map(() => 1);
    }
  }

  async bumpVersion(scope: CacheScope): Promise<number> {
    if (!this.redis) return 1;

    const script = `
      local current = redis.call('GET', KEYS[1])
      local next
      if not current then
        next = 2
        redis.call('SET', KEYS[1], '2', 'EX', ARGV[1])
      else
        next = redis.call('INCR', KEYS[1])
        redis.call('EXPIRE', KEYS[1], ARGV[1])
      end
      return tonumber(next)
    `;

    const value = Number(
      await this.redis.eval(
        script,
        1,
        versionKey(this.prefix, scope),
        String(VERSION_TTL_SECONDS),
      ),
    );
    if (!Number.isFinite(value) || value <= 0) {
      throw new Error(`Invalid cache version for ${scope}`);
    }
    return value;
  }

  async publish(payload: { scope: CacheScope; at: number }): Promise<number> {
    if (!this.redis) return 0;
    try {
      return await this.redis.publish(this.channel, JSON.stringify(payload));
    } catch (error) {
      cacheErrors.inc({ operation: 'publish' });
      this.logger.warn(`Cache invalidation publish failed: ${message(error)}`);
      return 0;
    }
  }

  clearLocal(source: 'pubsub' | 'write' | 'manual' = 'manual'): void {
    if (this.local.size > 0) this.local.clear();
    cacheLocalClears.inc({ source });
  }

  async ping(): Promise<{ ok: boolean; latencyMs: number; error?: string }> {
    if (!this.redis) return { ok: true, latencyMs: 0 };
    const started = process.hrtime.bigint();
    try {
      await this.redis.ping();
      return {
        ok: true,
        latencyMs: Number(process.hrtime.bigint() - started) / 1e6,
      };
    } catch (error) {
      return {
        ok: false,
        latencyMs: Number(process.hrtime.bigint() - started) / 1e6,
        error: message(error),
      };
    }
  }

  info() {
    return {
      enabled: this.enabled,
      singleFlight: this.singleFlight,
      localEnabled: this.localEnabled,
      prefix: this.prefix,
      inFlightLoads: this.inflight.size,
      localEntries: this.local.size,
    };
  }

  private setLocal(key: string, raw: string): void {
    const ttlMs = Math.max(1, Math.min(this.localTtlMs, 30_000));
    this.local.set(key, { value: raw, expiresAt: Date.now() + ttlMs });
  }

  private async ensureSubscribed(): Promise<void> {
    if (!this.subscriber) return;
    try {
      await this.subscriber.subscribe(this.channel);
      this.logger.log(`Subscribed to ${this.channel}`);
    } catch (error) {
      this.logger.warn(
        `Subscribe to ${this.channel} failed; retrying: ${message(error)}`,
      );
      this.subscribeTimer = setTimeout(
        () => void this.ensureSubscribed(),
        1000,
      );
      this.subscribeTimer.unref();
    }
  }
}

function parseVersion(value: string | null): number {
  const version = Number(value);
  return Number.isFinite(version) && version > 0 ? Math.trunc(version) : 1;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
