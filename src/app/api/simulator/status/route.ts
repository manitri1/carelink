import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { findDeviceById } from '@/lib/location/db';
import { getPollingStatus } from '@/lib/simulator/location-collector';

/**
 * Simulator 위치 수집 상태 조회
 * GET /api/simulator/status?deviceId={deviceId}
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const searchParams = request.nextUrl.searchParams;
    const deviceId = searchParams.get('deviceId');

    if (!deviceId) {
      return NextResponse.json(
        { error: 'deviceId is required' },
        { status: 400 }
      );
    }

    // 디바이스 조회
    const device = await findDeviceById(deviceId);
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }

    // Simulator 디바이스인지 확인
    if (device.locationServiceProvider !== 'simulator') {
      return NextResponse.json(
        { error: 'Device is not a Simulator device' },
        { status: 400 }
      );
    }

    // 폴링 상태 조회
    const pollingStatus = getPollingStatus(device.deviceId);

    // Simulator 상태 조회 (선택사항)
    let simulatorStatus: 'playing' | 'paused' | 'stopped' | undefined;
    try {
      const simulatorApiUrl = process.env.SIMULATOR_API_URL || 'http://localhost:3010';
      const config = device.simulatorConfig;
      const simulationId = config?.simulationId || 'default';
      
      // 여러 가능한 경로 시도
      const possiblePaths = [
        `${simulatorApiUrl}/api/simulation/status`,
        `${simulatorApiUrl}/simulation/status`,
        `${simulatorApiUrl}/api/status`,
        `${simulatorApiUrl}/status`,
      ];

      for (const path of possiblePaths) {
        try {
          const url = `${path}?id=${encodeURIComponent(simulationId)}`;
          const response = await fetch(url, {
            cache: 'no-store',
          });

          if (response.ok) {
            const data = await response.json();
            simulatorStatus = data.data?.status;
            console.log(`[Simulator Status API] 시뮬레이터 상태 조회 성공: ${path}`);
            break;
          }
        } catch (error) {
          continue;
        }
      }
    } catch (error) {
      console.warn('[Simulator Status API] Simulator API 조회 실패:', error);
    }

    return NextResponse.json({
      success: true,
      data: {
        deviceId: device.deviceId,
        isPolling: pollingStatus?.isActive ?? false,
        lastPollTime: pollingStatus?.lastPollTime 
          ? new Date(pollingStatus.lastPollTime).toISOString()
          : undefined,
        errorCount: pollingStatus?.errorCount ?? 0,
        simulatorStatus,
        error: pollingStatus?.lastError,
      },
    });
  } catch (error) {
    console.error('[Simulator Status API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get simulator status',
      },
      { status: 500 }
    );
  }
}

