import { NextRequest, NextResponse } from 'next/server';
import { findLocationLogsByPatientId, findLatestLocationByPatientId, findDevicesByPatientId } from '@/lib/location/db';
import { verifyAccessToken } from '@/lib/auth/jwt';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const { patientId } = await params;
    console.log('[Location API] 위치 데이터 조회 시도:', patientId);
    
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    let payload;
    try {
      payload = await verifyAccessToken(token);
      console.log('[Location API] 토큰 검증 성공:', payload.userId);
    } catch (error) {
      console.error('[Location API] 토큰 검증 실패:', error);
      return NextResponse.json(
        { error: '인증 토큰이 유효하지 않습니다.' },
        { status: 401 }
      );
    }

    // 권한 확인: 보호자는 자신의 환자만 조회 가능
    // TODO: 실제로는 환자와 사용자 관계를 확인해야 함

    const searchParams = request.nextUrl.searchParams;
    const latest = searchParams.get('latest') === 'true';
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    
    // 환자의 디바이스 확인하여 시뮬레이터 디바이스가 있는지 체크
    const devices = await findDevicesByPatientId(patientId);
    console.log('[Location API] 환자 디바이스 목록:', devices.map(d => ({
      deviceId: d.deviceId,
      locationServiceProvider: d.locationServiceProvider,
      isActive: d.isActive
    })));
    
    const hasSimulatorDevice = devices.some(device => device.locationServiceProvider === 'simulator');
    
    // 시뮬레이터 디바이스가 있으면 시뮬레이션 데이터도 포함
    // 또는 쿼리 파라미터로 명시적으로 지정된 경우 사용
    const includeSimulationParam = searchParams.get('includeSimulation');
    const includeSimulation = includeSimulationParam === 'true' 
      || (includeSimulationParam === null && hasSimulatorDevice);

    console.log('[Location API] 조회 옵션:', { 
      latest, 
      limit, 
      offset, 
      includeSimulation, 
      hasSimulatorDevice,
      includeSimulationParam,
      deviceCount: devices.length
    });

    if (latest) {
      console.log('[Location API] 최신 위치 조회 시도');
      const location = await findLatestLocationByPatientId(patientId, includeSimulation);
      if (!location) {
        console.log('[Location API] 최신 위치 없음 - null 반환');
        // 위치가 없을 때는 null을 반환 (404 대신) - React Query가 정상적으로 처리
        return NextResponse.json(
          { location: null },
          {
            status: 200,
            headers: {
              'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
              'Pragma': 'no-cache',
              'Expires': '0',
            },
          }
        );
      }
      console.log('[Location API] 최신 위치 조회 성공:', location.id);
      return NextResponse.json(
        { location },
        {
          status: 200,
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0',
          },
        }
      );
    }

    console.log('[Location API] 위치 이력 조회 시도');
    const logs = await findLocationLogsByPatientId(patientId, limit, offset, includeSimulation);
    console.log('[Location API] 위치 이력 조회 성공:', logs.length, '개 (includeSimulation:', includeSimulation, ')');

    return NextResponse.json(
      {
        locations: logs,
        count: logs.length,
        limit,
        offset,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0',
        },
      }
    );
  } catch (error) {
    console.error('[Location API] Get location logs error:', error);
    console.error('[Location API] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get location logs',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

