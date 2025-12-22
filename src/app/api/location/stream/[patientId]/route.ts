import { NextRequest } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { locationEventEmitter } from '@/lib/location/events/location-event-emitter';
import type { LocationLog } from '@/lib/location/types';

/**
 * Server-Sent Events (SSE) 스트림 API
 * 실시간 위치 데이터를 클라이언트에 전송
 * 
 * 인증: 쿼리 파라미터로 토큰 전달 (EventSource는 Authorization 헤더 미지원)
 * 사용법: /api/location/stream/[patientId]?token=...
 */
export const runtime = 'nodejs'; // Node.js 런타임 사용 (EventEmitter 필요)

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    // 인증 확인 (쿼리 파라미터 또는 헤더에서 토큰 추출)
    const searchParams = request.nextUrl.searchParams;
    const tokenFromQuery = searchParams.get('token');
    
    const authHeader = request.headers.get('authorization');
    const token = tokenFromQuery || (authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null);

    if (!token) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Token required' }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    try {
      await verifyAccessToken(token);
    } catch (error) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid token' }),
        { 
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    const { patientId } = await params;
    console.log(`[Location Stream API] SSE 연결 시작: patientId=${patientId}`);

    // ReadableStream 생성
    const stream = new ReadableStream({
      start(controller) {
        // 이벤트 리스너 등록
        const eventHandler = (location: LocationLog) => {
          try {
            const data = `data: ${JSON.stringify(location)}\n\n`;
            controller.enqueue(new TextEncoder().encode(data));
            console.log(`[Location Stream API] 데이터 전송: patientId=${patientId}, locationId=${location.id}`);
          } catch (error) {
            console.error('[Location Stream API] 데이터 전송 오류:', error);
          }
        };

        // 이벤트 리스너 등록
        locationEventEmitter.on(`patient:${patientId}`, eventHandler);

        // 초기 연결 확인 메시지
        const initMessage = `data: ${JSON.stringify({ type: 'connected', patientId, timestamp: new Date().toISOString() })}\n\n`;
        controller.enqueue(new TextEncoder().encode(initMessage));

        // 주기적 heartbeat 전송 (연결 유지)
        const heartbeatInterval = setInterval(() => {
          try {
            const heartbeat = `data: ${JSON.stringify({ type: 'heartbeat', timestamp: new Date().toISOString() })}\n\n`;
            controller.enqueue(new TextEncoder().encode(heartbeat));
          } catch (error) {
            clearInterval(heartbeatInterval);
            locationEventEmitter.removeListener(`patient:${patientId}`, eventHandler);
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
          locationEventEmitter.removeListener(`patient:${patientId}`, eventHandler);
          console.log(`[Location Stream API] SSE 연결 종료: patientId=${patientId}`);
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
        'X-Accel-Buffering': 'no', // Nginx 버퍼링 비활성화
      },
    });
  } catch (error) {
    console.error('[Location Stream API] 오류:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to establish stream' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

