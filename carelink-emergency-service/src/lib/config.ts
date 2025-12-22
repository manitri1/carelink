/**
 * 설정 관리
 */
export const config = {
  app: {
    name: process.env.APP_NAME || "CareLink Emergency Service",
    version: process.env.APP_VERSION || "1.0.0",
    port: parseInt(process.env.PORT || "3003", 10),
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
  emergency: {
    controlCenterApiUrl: process.env.CONTROL_CENTER_API_URL || "",
    controlCenterApiKey: process.env.CONTROL_CENTER_API_KEY || "",
    autoReportEnabled: process.env.AUTO_REPORT_ENABLED === "true",
    autoReportRiskThreshold: parseFloat(process.env.AUTO_REPORT_RISK_THRESHOLD || "0.8"),
  },
  logging: {
    level: process.env.LOG_LEVEL || "INFO",
  },
} as const;

