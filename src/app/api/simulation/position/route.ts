import { NextRequest, NextResponse } from 'next/server';

/**
 * 시뮬레이터 위치 조회 API (프록시)
 * localhost:3010에서 실행 중인 시뮬레이터의 현재 위치를 조회합니다.
 * 
 * GET /api/simulation/position?id={simulationId}&deviceId={deviceId}
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const simulationId = searchParams.get('id') || 'default';
    const deviceId = searchParams.get('deviceId') || 'default';

    // localhost:3010에서 실행 중인 시뮬레이터 API 호출
    const simulatorApiUrl = process.env.SIMULATOR_API_URL || 'http://localhost:3010';
    
    console.log(`[Simulation Position API] ⚙️ 설정 확인:`, {
      SIMULATOR_API_URL: process.env.SIMULATOR_API_URL,
      simulatorApiUrl,
      simulationId,
      deviceId,
      '환경변수 확인': process.env.SIMULATOR_API_URL ? '설정됨' : '기본값 사용'
    });
    
    // 시뮬레이터 API 경로 시도 (http://localhost:3010/api/simulation/position 우선)
    const possiblePaths = [
      `${simulatorApiUrl}/api/simulation/position`,  // 실제 시뮬레이터 엔드포인트
      `${simulatorApiUrl}/simulation/position`,
      `${simulatorApiUrl}/api/position`,
      `${simulatorApiUrl}/position`,
    ];

    let lastError: Error | null = null;
    let lastResponseStatus: number | null = null;
    
    for (const path of possiblePaths) {
      try {
        const url = `${path}?id=${encodeURIComponent(simulationId)}&deviceId=${encodeURIComponent(deviceId)}`;
        console.log(`[Simulation Position API] 🔄 시뮬레이터 API 호출 시도: ${url}`);
        
        const response = await fetch(url, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
          cache: 'no-store',
        });

        lastResponseStatus = response.status;
        console.log(`[Simulation Position API] 📡 응답 상태: ${response.status} ${response.statusText}`);

        if (response.ok) {
          const data = await response.json();
          console.log(`[Simulation Position API] ✅ 시뮬레이터 API 호출 성공: ${path}`);
          console.log(`[Simulation Position API] 📦 응답 데이터:`, JSON.stringify(data, null, 2));
          return NextResponse.json(data, {
            headers: {
              'Cache-Control': 'no-store, no-cache, must-revalidate',
            },
          });
        } else {
          const errorText = await response.text().catch(() => '응답 본문 읽기 실패');
          console.warn(`[Simulation Position API] ❌ ${path} 응답 실패: ${response.status} ${response.statusText}`, errorText);
        }
      } catch (error) {
        console.warn(`[Simulation Position API] ❌ ${path} 호출 실패:`, error);
        lastError = error instanceof Error ? error : new Error(String(error));
        continue;
      }
    }

    // 모든 경로 실패 시 기본값 반환
    console.warn('[Simulation Position API] ⚠️ 모든 시뮬레이터 API 경로 실패, 기본값 반환');
    console.warn('[Simulation Position API] 📋 마지막 에러:', lastError?.message);
    console.warn('[Simulation Position API] 📋 마지막 응답 상태:', lastResponseStatus);
    const defaultPosition = {
      deviceId,
      latitude: 37.5665,
      longitude: 126.9780,
      timestamp: Date.now(),
      speed: 0,
      course: 0,
      altitude: 50,
      accuracy: 10,
    };

    return NextResponse.json({
      success: true,
      data: {
        simulationId,
        position: defaultPosition,
        index: 0,
        totalPoints: 0,
        progress: 0,
        lastUpdated: Date.now(),
      },
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('[Simulation Position API] 오류:', error);
    return NextResponse.json(
      {
        error: '시뮬레이션 위치 데이터를 찾을 수 없습니다.',
        code: 'POSITION_NOT_FOUND',
      },
      { status: 404 }
    );
  }
}

