import { Injectable, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

import { DependencyUnavailableException } from '@/common/application/exceptions/dependency-unavailable.exception';
import { type CachePort } from '@/common/application/ports/cache.port';
import { type RedisConfig } from '@/config/redis.config';

@Injectable()
export class RedisCacheProvider implements CachePort, OnModuleDestroy {
  private readonly config: RedisConfig;
  private readonly client: Redis | null;

  constructor(configService: ConfigService) {
    this.config = configService.getOrThrow<RedisConfig>('redis');

    if (this.config.enabled && this.config.url) {
      this.client = new Redis(this.config.url, {
        lazyConnect: true,
        maxRetriesPerRequest: 2,
      });
    } else {
      this.client = null;
    }
  }

  isEnabled(): boolean {
    return this.config.enabled;
  }

  async get<T>(key: string): Promise<T | null> {
    const client = this.requireClient();
    const raw = await client.get(key);
    if (raw === null) {
      return null;
    }
    return JSON.parse(raw) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const client = this.requireClient();
    const serialized = JSON.stringify(value);
    if (ttlSeconds && ttlSeconds > 0) {
      await client.set(key, serialized, 'EX', ttlSeconds);
    } else {
      await client.set(key, serialized);
    }
  }

  async delete(key: string): Promise<void> {
    const client = this.requireClient();
    await client.del(key);
  }

  async isHealthy(): Promise<boolean> {
    if (!this.config.enabled || !this.client) {
      return false;
    }
    try {
      const response = await this.client.ping();
      return response === 'PONG';
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client && this.client.status !== 'end') {
      await this.client.quit();
    }
  }

  private requireClient(): Redis {
    if (!this.config.enabled || !this.client) {
      throw new DependencyUnavailableException(
        'Redis cache is disabled. Set REDIS_ENABLED=true and configure REDIS_URL.',
      );
    }
    return this.client;
  }
}
