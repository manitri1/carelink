/**
 * Redis 클라이언트 유틸리티
 * 서버 사이드에서만 사용 가능
 */
import "server-only";
import { createClient, type RedisClientType } from "redis";

let redisClient: RedisClientType | null = null;
let subscriber: RedisClientType | null = null;

const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";
const REDIS_DB = parseInt(process.env.REDIS_DB || "0", 10);

/**
 * Redis 클라이언트 가져오기
 */
export async function getRedisClient(): Promise<RedisClientType> {
  if (!redisClient) {
    redisClient = createClient({
      url: REDIS_URL,
    });

    redisClient.on("error", (err) => {
      console.error("[Redis Client] Error:", err);
    });

    await redisClient.connect();
    console.log("[Redis Client] Connected to", REDIS_URL);
  }

  return redisClient;
}

/**
 * Redis 구독자 가져오기
 */
export async function getRedisSubscriber(): Promise<RedisClientType> {
  if (!subscriber) {
    const client = await getRedisClient();
    subscriber = client.duplicate();

    subscriber.on("error", (err) => {
      console.error("[Redis Subscriber] Error:", err);
    });

    await subscriber.connect();
    console.log("[Redis Subscriber] Connected");
  }

  return subscriber;
}

/**
 * Redis 연결 종료
 */
export async function closeRedisConnections(): Promise<void> {
  if (subscriber) {
    await subscriber.quit();
    subscriber = null;
  }
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

