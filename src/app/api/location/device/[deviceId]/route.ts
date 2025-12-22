import { NextRequest, NextResponse } from 'next/server';
import { findDeviceByDeviceId, findLocationLogsByPatientId, findLatestLocationByPatientId } from '@/lib/location/db';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    console.log('[Location Device API] 위치 데이터 조회 시도:', deviceId);
    
    // deviceId로 기기 찾기
    const device = await findDeviceByDeviceId(deviceId);
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const latest = searchParams.get('latest') === 'true';
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    
    // 데이터 소스 파라미터 추가 (새로운 방식)
    const dataSource = searchParams.get('dataSource') || 'real'; // 'real' | 'simulation' | 'all'
    
    // 하위 호환성을 위한 includeSimulation 파라미터
    const includeSimulationParam = searchParams.get('includeSimulation');
    let includeSimulation = false;
    let simulationOnly = false;
    
    // dataSource 파라미터 우선 처리
    if (dataSource === 'simulation') {
      // 시뮬레이션 데이터만 조회 (데이터베이스 레벨 필터링)
      simulationOnly = true;
      includeSimulation = false; // simulationOnly가 우선
    } else if (dataSource === 'all') {
      // 모든 데이터 조회
      includeSimulation = true;
    } else if (includeSimulationParam === 'true') {
      // 하위 호환성: 기존 includeSimulation 파라미터도 지원
      includeSimulation = true;
    }
    // dataSource === 'real'인 경우 기본값 유지 (includeSimulation = false)
    
    const startTime = searchParams.get('startTime'); // 수집 시작 시간 (ISO string)
    const endTime = searchParams.get('endTime'); // 수집 종료 시간 (ISO string)

    console.log('[Location Device API] 조회 옵션:', { latest, limit, offset, dataSource, includeSimulation, startTime, endTime });

    if (latest) {
      console.log('[Location Device API] 최신 위치 조회 시도');
      const location = await findLatestLocationByPatientId(device.patientId);
      if (!location) {
        return NextResponse.json({ location: null }, { status: 200 });
      }
      console.log('[Location Device API] 최신 위치 조회 성공:', location.id);
      return NextResponse.json({ location }, { status: 200 });
    }

    console.log('[Location Device API] 위치 이력 조회 시도');
    // dataSource에 따라 데이터베이스 레벨에서 필터링 (페이지네이션 보장)
    let logs = await findLocationLogsByPatientId(
      device.patientId, 
      limit, 
      offset, 
      includeSimulation,
      simulationOnly
    );
    
    console.log('[Location Device API] 위치 이력 조회 성공:', logs.length, '개 (dataSource:', dataSource, ')');
    
    // 수집 시작 시간이 지정되어 있으면 필터링
    // 참고: 시간 필터링은 페이지네이션 후에 적용되므로, 정확한 페이지네이션을 위해서는
    // 데이터베이스 레벨에서 시간 필터링을 적용하는 것이 이상적입니다.
    // 현재는 클라이언트 측 필터링으로 구현되어 있습니다.
    if (startTime) {
      const startDate = new Date(startTime);
      console.log('[Location Device API] 수집 시작 시간 이후 데이터 필터링:', startDate.toISOString());
      console.log('[Location Device API] 필터링 전 데이터 샘플 (최신 3개):', 
        logs.slice(0, 3).map(log => ({
          id: log.id,
          timestamp: log.timestamp,
          timestampISO: new Date(log.timestamp).toISOString(),
        }))
      );
      const beforeFilter = logs.length;
      logs = logs.filter(log => {
        const logTimestamp = new Date(log.timestamp);
        return logTimestamp >= startDate;
      });
      console.log('[Location Device API] 시작 시간 필터링 결과:', beforeFilter, '개 ->', logs.length, '개');
      
      // 수집 종료 시간이 지정되어 있으면 추가 필터링
      if (endTime) {
        const endDate = new Date(endTime);
        console.log('[Location Device API] 수집 종료 시간 이전 데이터 필터링:', endDate.toISOString());
        const beforeEndFilter = logs.length;
        logs = logs.filter(log => {
          const logTimestamp = new Date(log.timestamp);
          return logTimestamp <= endDate;
        });
        console.log('[Location Device API] 종료 시간 필터링 결과:', beforeEndFilter, '개 ->', logs.length, '개');
      }
    }
    
    console.log('[Location Device API] 위치 이력 조회 성공:', logs.length, '개');

    return NextResponse.json(
      {
        locations: logs,
        count: logs.length,
        limit,
        offset,
        dataSource, // 응답에 dataSource 포함
        device: {
          id: device.id,
          deviceId: device.deviceId,
          patientId: device.patientId,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Location Device API] Get location logs error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get location logs',
      },
      { status: 500 }
    );
  }
}

