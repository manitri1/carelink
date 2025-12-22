import { NextRequest } from 'next/server';
import { processingHistoryStore } from '@/lib/location/utils/processing-history-store';
import type { ProcessingHistoryItem } from '@/lib/location/utils/processing-history-store';

/**
 * 처리 이력 실시간 스트림 API (SSE)
 * 외부에서 위치 데이터가 들어올 때만 처리 이력을 실시간으로 전송합니다.
 * 
 * 폴링 방식이 아닌 이벤트 기반으로 동작하여 불필요한 요청을 방지합니다.
 */
export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    console.log(`[Processing History Stream API] SSE 연결 시작: deviceId=${deviceId}`);

    // 초기 데이터 전송 (현재까지의 처리 이력)
    const initialHistory = processingHistoryStore.getHistory(deviceId, 10);
    const currentProcessing = processingHistoryStore.getCurrentProcessing(deviceId);
    const statistics = processingHistoryStore.getStatistics(deviceId);

    console.log(`[Processing History Stream API] 초기 데이터:`, {
      historyCount: initialHistory.length,
      hasCurrentProcessing: !!currentProcessing,
      statistics,
    });

    const stream = new ReadableStream({
      start(controller) {
        console.log(`[Processing History Stream API] 스트림 start 함수 실행: deviceId=${deviceId}`);
        
        try {
          // 초기 데이터 전송 (Date 객체를 ISO 문자열로 변환)
          const initData = {
            type: 'initial',
            history: initialHistory.map(item => ({
              ...item,
              timestamp: item.timestamp.toISOString(),
              location: item.location ? {
                ...item.location,
                timestamp: item.location.timestamp.toISOString(),
              } : undefined,
            })),
            currentProcessing: currentProcessing ? {
              ...currentProcessing,
              timestamp: currentProcessing.timestamp.toISOString(),
            } : null,
            statistics: statistics ? {
              ...statistics,
              lastProcessed: statistics.lastProcessed?.toISOString(),
            } : null,
          };
          
          console.log(`[Processing History Stream API] 초기 데이터 직렬화 시도: deviceId=${deviceId}`);
          const initMessage = `data: ${JSON.stringify(initData)}\n\n`;
          console.log(`[Processing History Stream API] 초기 메시지 길이: ${initMessage.length} bytes`);
          
          controller.enqueue(new TextEncoder().encode(initMessage));
          console.log(`[Processing History Stream API] 초기 데이터 전송 완료: deviceId=${deviceId}`);
        } catch (error) {
          console.error('[Processing History Stream API] 초기 데이터 전송 오류:', error);
          console.error('[Processing History Stream API] 오류 상세:', error instanceof Error ? error.stack : String(error));
          // 에러가 발생해도 스트림은 계속 유지
        }

        // 이벤트 리스너 등록: 새로운 처리 이력이 추가될 때만 전송
        const eventHandler = (item: ProcessingHistoryItem) => {
          try {
            // 최신 통계 조회
            const latestStatistics = processingHistoryStore.getStatistics(deviceId);
            const latestCurrentProcessing = processingHistoryStore.getCurrentProcessing(deviceId);
            const latestHistory = processingHistoryStore.getHistory(deviceId, 10);

            // Date 객체를 ISO 문자열로 변환
            const updateData = {
              type: 'update',
              newItem: {
                ...item,
                timestamp: item.timestamp.toISOString(),
                location: item.location ? {
                  ...item.location,
                  timestamp: item.location.timestamp.toISOString(),
                } : undefined,
              },
              history: latestHistory.map(h => ({
                ...h,
                timestamp: h.timestamp.toISOString(),
                location: h.location ? {
                  ...h.location,
                  timestamp: h.location.timestamp.toISOString(),
                } : undefined,
              })),
              currentProcessing: latestCurrentProcessing ? {
                ...latestCurrentProcessing,
                timestamp: latestCurrentProcessing.timestamp.toISOString(),
              } : null,
              statistics: latestStatistics ? {
                ...latestStatistics,
                lastProcessed: latestStatistics.lastProcessed?.toISOString(),
              } : null,
            };
            const data = `data: ${JSON.stringify(updateData)}\n\n`;
            controller.enqueue(new TextEncoder().encode(data));
            console.log(`[Processing History Stream API] 처리 이력 업데이트 전송: deviceId=${deviceId}, itemId=${item.id}`);
          } catch (error) {
            console.error('[Processing History Stream API] 데이터 전송 오류:', error);
          }
        };

        // 디바이스별 이벤트 리스너 등록
        processingHistoryStore.on(`device:${deviceId}`, eventHandler);

        // 연결 확인 메시지
        const connectedMessage = `data: ${JSON.stringify({ type: 'connected', deviceId, timestamp: new Date().toISOString() })}\n\n`;
        controller.enqueue(new TextEncoder().encode(connectedMessage));

        // 주기적 heartbeat 전송 (연결 유지)
        const heartbeatInterval = setInterval(() => {
          try {
            const heartbeat = `data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date().toISOString() })}\n\n`;
            controller.enqueue(new TextEncoder().encode(heartbeat));
          } catch (error) {
            clearInterval(heartbeatInterval);
            processingHistoryStore.removeListener(`device:${deviceId}`, eventHandler);
            try {
              controller.close();
            } catch {
              // 이미 닫혔을 수 있음
            }
          }
        }, 30000); // 30초마다 heartbeat

        // 연결 종료 시 정리 함수
        const cleanup = () => {
          clearInterval(heartbeatInterval);
          processingHistoryStore.removeListener(`device:${deviceId}`, eventHandler);
          console.log(`[Processing History Stream API] SSE 연결 종료: deviceId=${deviceId}`);
        };

        // 요청 취소 시 정리
        request.signal.addEventListener('abort', () => {
          cleanup();
          try {
            controller.close();
          } catch (error) {
            // 이미 닫혔을 수 있음
          }
        });
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no',
      },
    });
  } catch (error) {
    console.error('[Processing History Stream API] 오류:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to establish stream' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

