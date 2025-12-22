/**
 * 마이크로 서비스 이벤트 구독자
 * 서버 사이드에서만 사용 가능
 */
import "server-only";
import { getRedisSubscriber } from "@/lib/redis/client";
import type { RedisClientType } from "redis";

let subscriber: RedisClientType | null = null;
let isSubscribed = false;

export interface AIPredictionEvent {
  type: "ai.prediction";
  payload: {
    patientId: string;
    riskScore: number;
    isAnomaly: boolean;
    predictionId: string;
  };
  timestamp: string;
  source: string;
}

type AIPredictionHandler = (event: AIPredictionEvent) => void | Promise<void>;

const aiPredictionHandlers: Set<AIPredictionHandler> = new Set();

/**
 * AI 예측 이벤트 구독 시작
 */
export async function startEventSubscriber(): Promise<void> {
  if (isSubscribed) {
    console.log("[Event Subscriber] 이미 구독 중입니다");
    return;
  }

  try {
    subscriber = await getRedisSubscriber();

    await subscriber.subscribe("ai.prediction", (message: string) => {
      try {
        const event: AIPredictionEvent = JSON.parse(message);
        console.log("[Event Subscriber] ai.prediction 이벤트 수신:", {
          patientId: event.payload.patientId,
          riskScore: event.payload.riskScore,
        });

        // 모든 핸들러 호출
        aiPredictionHandlers.forEach((handler) => {
          try {
            const result = handler(event);
            if (result instanceof Promise) {
              result.catch((error) => {
                console.error("[Event Subscriber] 핸들러 실행 오류:", error);
              });
            }
          } catch (error) {
            console.error("[Event Subscriber] 핸들러 실행 오류:", error);
          }
        });
      } catch (error) {
        console.error("[Event Subscriber] 이벤트 파싱 오류:", error);
      }
    });

    isSubscribed = true;
    console.log("[Event Subscriber] ai.prediction 이벤트 구독 시작");
  } catch (error) {
    console.error("[Event Subscriber] 구독 시작 실패:", error);
    throw error;
  }
}

/**
 * AI 예측 이벤트 핸들러 등록
 */
export function onAIPrediction(handler: AIPredictionHandler): () => void {
  aiPredictionHandlers.add(handler);
  
  // 구독이 시작되지 않았으면 시작
  if (!isSubscribed) {
    startEventSubscriber().catch((error) => {
      console.error("[Event Subscriber] 구독 시작 실패:", error);
    });
  }

  // 핸들러 제거 함수 반환
  return () => {
    aiPredictionHandlers.delete(handler);
  };
}

/**
 * 이벤트 구독자 종료
 */
export async function stopEventSubscriber(): Promise<void> {
  if (subscriber && isSubscribed) {
    try {
      await subscriber.unsubscribe("ai.prediction");
      isSubscribed = false;
      aiPredictionHandlers.clear();
      console.log("[Event Subscriber] 구독 종료");
    } catch (error) {
      console.error("[Event Subscriber] 구독 종료 실패:", error);
    }
  }
}

