/**
 * 마이크로 서비스 이벤트 발행 유틸리티
 * 서버 사이드에서만 사용 가능
 */
import "server-only";
import { getRedisClient } from "@/lib/redis/client";

/**
 * location.received 이벤트 발행
 */
export async function publishLocationReceivedEvent(locationLog: {
  id: string;
  patientId: string;
  deviceId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  altitude?: number;
  timestamp: string;
}): Promise<void> {
  try {
    const redisClient = await getRedisClient();
    
    const event = {
      type: "location.received",
      payload: {
        locationLog: {
          id: locationLog.id,
          patientId: locationLog.patientId,
          deviceId: locationLog.deviceId,
          latitude: locationLog.latitude,
          longitude: locationLog.longitude,
          accuracy: locationLog.accuracy,
          speed: locationLog.speed,
          altitude: locationLog.altitude,
          timestamp: locationLog.timestamp,
        },
      },
      timestamp: new Date().toISOString(),
      source: "carelink-main-platform",
    };

    await redisClient.publish("location.received", JSON.stringify(event));
    console.log("[Event Publisher] location.received 이벤트 발행:", {
      patientId: locationLog.patientId,
      locationLogId: locationLog.id,
    });
  } catch (error) {
    console.error("[Event Publisher] location.received 이벤트 발행 실패:", error);
    // 이벤트 발행 실패는 치명적이지 않으므로 에러를 던지지 않음
  }
}

