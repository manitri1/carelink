/**
 * 마이크로 서비스 통신 로그 실시간 스트림 API
 */
import { NextRequest } from "next/server";
import { getRedisSubscriber } from "@/lib/redis/client";

// 이벤트 채널 목록
const EVENT_CHANNELS = [
  "location.received",
  "geofence.exit",
  "ai.prediction",
  "emergency.triggered",
];

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const subscriber = await getRedisSubscriber();

        // 모든 이벤트 채널 구독
        for (const channel of EVENT_CHANNELS) {
          await subscriber.subscribe(channel, (message: string) => {
            try {
              const event = JSON.parse(message);
              const logEntry = {
                type: "event",
                timestamp: new Date().toISOString(),
                channel,
                direction: "received",
                event,
              };

              const data = `data: ${JSON.stringify(logEntry)}\n\n`;
              controller.enqueue(encoder.encode(data));
            } catch (error) {
              console.error("[Microservices Logs] Error parsing event:", error);
            }
          });
        }

        console.log("[Microservices Logs] Subscribed to all event channels");

        // 연결 확인 메시지
        const connectedMessage = {
          type: "connected",
          timestamp: new Date().toISOString(),
          channels: EVENT_CHANNELS,
        };
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(connectedMessage)}\n\n`)
        );

        // Heartbeat 메시지 (30초마다)
        const heartbeatInterval = setInterval(() => {
          const heartbeat = {
            type: "heartbeat",
            timestamp: new Date().toISOString(),
          };
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(heartbeat)}\n\n`)
          );
        }, 30000);

        // 클라이언트 연결 종료 시 정리
        request.signal.addEventListener("abort", () => {
          clearInterval(heartbeatInterval);
          // 구독 해제는 Redis 클라이언트가 자동으로 처리
          controller.close();
        });
      } catch (error) {
        console.error("[Microservices Logs] Stream error:", error);
        const errorMessage = {
          type: "error",
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : "Unknown error",
        };
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(errorMessage)}\n\n`)
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

