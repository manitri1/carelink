import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { findDeviceById } from '@/lib/location/db';
import { stopPollingForDevice } from '@/lib/simulator/location-collector';

/**
 * Simulator 위치 수집 중지
 * POST /api/simulator/stop
 */
export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { deviceId } = body;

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

    // 폴링 중지
    stopPollingForDevice(device.deviceId);

    return NextResponse.json({
      success: true,
      message: 'Simulator 위치 수집이 중지되었습니다.',
    });
  } catch (error) {
    console.error('[Simulator Stop API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to stop simulator polling',
      },
      { status: 500 }
    );
  }
}

