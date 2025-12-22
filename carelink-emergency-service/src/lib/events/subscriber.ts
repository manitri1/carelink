/**
 * 이벤트 구독자
 */
import { createClient, type RedisClientType } from "redis";
import type { GeofenceExitEvent, AIPredictionEvent, EmergencyTriggeredEvent } from "@/lib/types/events";
import { createEmergencyReport } from "@/lib/emergency/db";
import { submitToControlCenter } from "@/lib/emergency/control-center";
import { config } from "@/lib/config";

let redisClient: RedisClientType | null = null;
let subscriber: RedisClientType | null = null;

/**
 * 이벤트 구독자 시작
 */
export async function startEmergencyWorker(): Promise<void> {
  try {
    redisClient = createClient({
      url: config.redis.url,
    });
    
    subscriber = redisClient.duplicate();
    
    redisClient.on("error", (err) => {
      console.error("[Emergency Worker] Redis client error:", err);
    });
    
    subscriber.on("error", (err) => {
      console.error("[Emergency Worker] Redis subscriber error:", err);
    });
    
    await redisClient.connect();
    await subscriber.connect();
    
    console.log("[Emergency Worker] Redis connected", config.redis.url);
    
    // Geo-fence 이탈 이벤트 구독
    await subscriber.subscribe("geofence.exit", (message: string) => {
      handleGeofenceExit(message).catch((error) => {
        console.error("[Emergency Worker] Error handling geofence exit:", error);
      });
    });
    
    // AI 예측 이벤트 구독
    await subscriber.subscribe("ai.prediction", (message: string) => {
      handleAIPrediction(message).catch((error) => {
        console.error("[Emergency Worker] Error handling AI prediction:", error);
      });
    });
    
    console.log("[Emergency Worker] Subscribed to geofence.exit and ai.prediction events");
  } catch (error) {
    console.error("[Emergency Worker] Failed to start:", error);
    throw error;
  }
}

/**
 * Geo-fence 이탈 이벤트 처리
 */
async function handleGeofenceExit(message: string): Promise<void> {
  try {
    const event: GeofenceExitEvent = JSON.parse(message);
    const { patientId, location } = event.payload;
    
    console.log("[Emergency Worker] Geofence exit event received", { patientId });
    
    // 자동 신고 설정 확인
    if (!config.emergency.autoReportEnabled) {
      console.log("[Emergency Worker] Auto-report is disabled");
      return;
    }
    
    // 긴급 신고 생성
    const report = await createEmergencyReport({
      patientId,
      userId: "", // TODO: 환자의 보호자 ID 조회 필요
      triggerType: "geofence_exit",
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
    });
    
    // 관제센터에 제출
    try {
      const controlCenterReportId = await submitToControlCenter(report);
      console.log("[Emergency Worker] Report submitted to control center", {
        reportId: report.id,
        controlCenterReportId,
      });
    } catch (error) {
      console.error("[Emergency Worker] Failed to submit to control center:", error);
    }
    
    // 이벤트 발행
    if (redisClient) {
      const triggeredEvent: EmergencyTriggeredEvent = {
        type: "emergency.triggered",
        payload: {
          patientId,
          reportId: report.id,
          triggerType: "geofence_exit",
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
        },
        timestamp: new Date().toISOString(),
        source: "carelink-emergency-service",
      };
      
      await redisClient.publish("emergency.triggered", JSON.stringify(triggeredEvent));
    }
    
    console.log("[Emergency Worker] Emergency report created", { reportId: report.id });
  } catch (error) {
    console.error("[Emergency Worker] Error handling geofence exit:", error);
  }
}

/**
 * AI 예측 이벤트 처리
 */
async function handleAIPrediction(message: string): Promise<void> {
  try {
    const event: AIPredictionEvent = JSON.parse(message);
    const { patientId, riskScore } = event.payload;
    
    console.log("[Emergency Worker] AI prediction event received", { patientId, riskScore });
    
    // 위험 점수가 임계값 이상인 경우에만 처리
    if (riskScore < config.emergency.autoReportRiskThreshold) {
      console.log("[Emergency Worker] Risk score below threshold", { riskScore });
      return;
    }
    
    // 자동 신고 설정 확인
    if (!config.emergency.autoReportEnabled) {
      console.log("[Emergency Worker] Auto-report is disabled");
      return;
    }
    
    // TODO: 최신 위치 데이터 조회
    const location = {
      latitude: 0,
      longitude: 0,
    };
    
    // 긴급 신고 생성
    const report = await createEmergencyReport({
      patientId,
      userId: "", // TODO: 환자의 보호자 ID 조회 필요
      triggerType: "ai_high_risk",
      location,
      riskScore,
    });
    
    // 관제센터에 제출
    try {
      const controlCenterReportId = await submitToControlCenter(report);
      console.log("[Emergency Worker] Report submitted to control center", {
        reportId: report.id,
        controlCenterReportId,
      });
    } catch (error) {
      console.error("[Emergency Worker] Failed to submit to control center:", error);
    }
    
    // 이벤트 발행
    if (redisClient) {
      const triggeredEvent: EmergencyTriggeredEvent = {
        type: "emergency.triggered",
        payload: {
          patientId,
          reportId: report.id,
          triggerType: "ai_high_risk",
          location,
          riskScore,
        },
        timestamp: new Date().toISOString(),
        source: "carelink-emergency-service",
      };
      
      await redisClient.publish("emergency.triggered", JSON.stringify(triggeredEvent));
    }
    
    console.log("[Emergency Worker] Emergency report created", { reportId: report.id });
  } catch (error) {
    console.error("[Emergency Worker] Error handling AI prediction:", error);
  }
}

/**
 * 이벤트 구독자 종료
 */
export async function stopEmergencyWorker(): Promise<void> {
  try {
    if (subscriber) {
      await subscriber.unsubscribe("geofence.exit");
      await subscriber.unsubscribe("ai.prediction");
      await subscriber.quit();
      subscriber = null;
    }
    
    if (redisClient) {
      await redisClient.quit();
      redisClient = null;
    }
    
    console.log("[Emergency Worker] Stopped");
  } catch (error) {
    console.error("[Emergency Worker] Error stopping:", error);
  }
}

