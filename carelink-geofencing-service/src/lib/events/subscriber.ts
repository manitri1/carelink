/**
 * 이벤트 구독자
 */
import { createClient, type RedisClientType } from "redis";
import type { LocationReceivedEvent, GeofenceExitEvent } from "@/lib/types/events";
import { findActiveGeofencesByPatientId } from "@/lib/geofencing/db";
import { findExitedGeofences } from "@/lib/geofencing/engine";
import { saveGeofenceAlert } from "@/lib/geofencing/db";
import { config } from "@/lib/config";

let redisClient: RedisClientType | null = null;
let subscriber: RedisClientType | null = null;

/**
 * 이벤트 구독자 시작
 */
export async function startGeofencingWorker(): Promise<void> {
  try {
    // Redis 클라이언트 생성
    redisClient = createClient({
      url: config.redis.url,
    });
    
    subscriber = redisClient.duplicate();
    
    // 에러 핸들러 설정
    redisClient.on("error", (err) => {
      console.error("[Geo-fencing Worker] Redis client error:", err);
    });
    
    subscriber.on("error", (err) => {
      console.error("[Geo-fencing Worker] Redis subscriber error:", err);
    });
    
    await redisClient.connect();
    await subscriber.connect();
    
    console.log("[Geo-fencing Worker] Redis connected", config.redis.url);
    
    // 위치 데이터 수신 이벤트 구독
    await subscriber.subscribe("location.received", (message: string) => {
      handleLocationReceived(message).catch((error) => {
        console.error("[Geo-fencing Worker] Error in message handler:", error);
      });
    });
    
    console.log("[Geo-fencing Worker] Subscribed to location.received events");
  } catch (error) {
    console.error("[Geo-fencing Worker] Failed to start:", error);
    throw error;
  }
}

/**
 * 위치 데이터 수신 이벤트 처리
 */
async function handleLocationReceived(message: string): Promise<void> {
  try {
    const event: LocationReceivedEvent = JSON.parse(message);
    const { locationLog } = event.payload;
    const { patientId, latitude, longitude, accuracy } = locationLog;
    
    console.log(
      "[Geo-fencing Worker] Location received",
      { patientId, latitude, longitude }
    );
    
    // 환자의 활성화된 Geo-fence 조회
    const geoFences = await findActiveGeofencesByPatientId(patientId);
    
    if (geoFences.length === 0) {
      console.log("[Geo-fencing Worker] No active geofences for patient", patientId);
      return;
    }
    
    // 이탈한 Geo-fence 찾기
    const exited = await findExitedGeofences(
      geoFences,
      latitude,
      longitude,
      accuracy
    );
    
    if (exited.length === 0) {
      console.log("[Geo-fencing Worker] No geofence exit detected");
      return;
    }
    
    // 각 이탈한 Geo-fence에 대해 경보 처리
    for (const { geoFence, distance } of exited) {
      await handleGeofenceExit(patientId, geoFence.id, locationLog, distance);
    }
  } catch (error) {
    console.error("[Geo-fencing Worker] Error handling location event:", error);
  }
}

/**
 * Geo-fence 이탈 처리
 */
async function handleGeofenceExit(
  patientId: string,
  geoFenceId: string,
  location: { latitude: number; longitude: number; timestamp: string },
  distance: number
): Promise<void> {
  try {
    console.log(
      "[Geo-fencing Worker] Geofence exit detected",
      { patientId, geoFenceId, distance }
    );
    
    // 경보 로그 저장
    const alert = await saveGeofenceAlert({
      patientId,
      geoFenceId,
      alertType: "exit",
      latitude: location.latitude,
      longitude: location.longitude,
      distance,
      timestamp: new Date(location.timestamp),
      notificationSent: false,
      notificationChannels: [],
    });
    
    // 이탈 이벤트 발행
    if (redisClient) {
      const exitEvent: GeofenceExitEvent = {
        type: "geofence.exit",
        payload: {
          patientId,
          geoFenceId,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            timestamp: location.timestamp,
          },
          distance,
        },
        timestamp: new Date().toISOString(),
        source: "carelink-geofencing-service",
      };
      
      await redisClient.publish("geofence.exit", JSON.stringify(exitEvent));
    }
    
    console.log("[Geo-fencing Worker] Geofence exit event published", { alertId: alert.id });
  } catch (error) {
    console.error("[Geo-fencing Worker] Error handling geofence exit:", error);
  }
}

/**
 * 이벤트 구독자 종료
 */
export async function stopGeofencingWorker(): Promise<void> {
  try {
    if (subscriber) {
      await subscriber.unsubscribe("location.received");
      await subscriber.quit();
      subscriber = null;
    }
    
    if (redisClient) {
      await redisClient.quit();
      redisClient = null;
    }
    
    console.log("[Geo-fencing Worker] Stopped");
  } catch (error) {
    console.error("[Geo-fencing Worker] Error stopping:", error);
  }
}

