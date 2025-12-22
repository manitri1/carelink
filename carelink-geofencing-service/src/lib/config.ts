/**
 * 설정 관리
 */
export const config = {
  app: {
    name: process.env.APP_NAME || "CareLink Geo-fencing Service",
    version: process.env.APP_VERSION || "1.0.0",
    port: parseInt(process.env.PORT || "3002", 10),
  },
  database: {
    url: process.env.DATABASE_URL,
    supabaseUrl: process.env.SUPABASE_URL,
    supabaseKey: process.env.SUPABASE_KEY,
  },
  redis: {
    url: process.env.REDIS_URL || "redis://localhost:6379",
    db: parseInt(process.env.REDIS_DB || "0", 10),
  },
  geofencing: {
    defaultBufferDistance: parseFloat(process.env.GEOFENCE_BUFFER_DISTANCE || "10"), // 미터
    maxResponseTime: parseFloat(process.env.MAX_RESPONSE_TIME || "2"), // 초
  },
  logging: {
    level: process.env.LOG_LEVEL || "INFO",
  },
} as const;

