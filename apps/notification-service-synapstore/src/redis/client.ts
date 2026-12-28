import { Redis } from "ioredis";

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

console.log(`Connecting to Redis at ${REDIS_URL}`);

// Main client for general operations
export const redis = new Redis(REDIS_URL, {
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

// Dedicated client for blocking operations (like XREAD)
export const redisSubscriber = new Redis(REDIS_URL, {
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

redis.on("error", (err) => console.error("Redis Client Error:", err));
redisSubscriber.on("error", (err) =>
  console.error("Redis Subscriber Error:", err),
);
