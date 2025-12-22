import { NextRequest, NextResponse } from 'next/server';
import {
  createDevice,
  findDevicesByPatientId,
  findDeviceByDeviceId,
  updateDevice,
} from '@/lib/location/db';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { startPollingForDevice } from '@/lib/simulator/location-collector';
import type { Device } from '@/lib/location/types';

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
    const patientId = searchParams.get('patientId');

    if (!patientId) {
      return NextResponse.json(
        { error: 'patientId is required' },
        { status: 400 }
      );
    }

    const devices = await findDevicesByPatientId(patientId);

    return NextResponse.json({ devices }, { status: 200 });
  } catch (error) {
    console.error('Get devices error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to get devices',
      },
      { status: 500 }
    );
  }
}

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
    let payload;
    try {
      payload = await verifyAccessToken(token);
      console.log('[Device API] 토큰 검증 성공:', payload.userId);
    } catch (error) {
      console.error('[Device API] 토큰 검증 실패:', error);
      return NextResponse.json(
        { error: '인증 토큰이 유효하지 않습니다.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    console.log('[Device API] 요청 본문:', JSON.stringify(body, null, 2));

    const deviceData: Omit<Device, 'id' | 'createdAt' | 'updatedAt'> = {
      patientId: body.patientId,
      deviceId: body.deviceId,
      deviceType: body.deviceType || 'BLE',
      batteryLevel: body.batteryLevel || 100,
      lastSeen: new Date(),
      isActive: body.isActive !== undefined ? body.isActive : true,
      locationServiceProvider: body.locationServiceProvider || 'simulator',
      simulatorConfig: body.simulatorConfig,
    };

    if (!deviceData.patientId || !deviceData.deviceId) {
      console.error('[Device API] 필수 필드 누락:', { patientId: deviceData.patientId, deviceId: deviceData.deviceId });
      return NextResponse.json(
        { error: 'patientId and deviceId are required' },
        { status: 400 }
      );
    }

    // 기기 ID 중복 체크
    console.log('[Device API] 기기 ID 중복 체크:', deviceData.deviceId);
    const existingDevice = await findDeviceByDeviceId(deviceData.deviceId);
    
    if (existingDevice) {
      console.log('[Device API] 기존 기기 발견:', existingDevice.id);
      
      // 같은 환자에게 이미 연결되어 있는 경우
      if (existingDevice.patientId === deviceData.patientId) {
        console.log('[Device API] 같은 환자에게 이미 연결된 기기, 업데이트 수행');
        // 기존 기기 정보 업데이트
        const updatedDevice = await updateDevice(existingDevice.id, {
          deviceType: deviceData.deviceType,
          batteryLevel: deviceData.batteryLevel,
          lastSeen: deviceData.lastSeen,
          isActive: deviceData.isActive,
          locationServiceProvider: deviceData.locationServiceProvider,
          simulatorConfig: deviceData.simulatorConfig,
        });
        
        if (!updatedDevice) {
          return NextResponse.json(
            { error: '기기 업데이트에 실패했습니다.' },
            { status: 500 }
          );
        }
        
        console.log('[Device API] 기기 업데이트 성공:', updatedDevice.id);
        return NextResponse.json(
          { 
            device: updatedDevice,
            message: '이미 등록된 기기입니다. 정보가 업데이트되었습니다.',
          },
          { status: 200 }
        );
      } else {
        // 다른 환자에게 연결되어 있는 경우
        console.log('[Device API] 다른 환자에게 연결된 기기 발견');
        return NextResponse.json(
          {
            error: `기기 ID "${deviceData.deviceId}"는 이미 다른 환자에게 등록되어 있습니다.`,
            existingDevice: {
              id: existingDevice.id,
              patientId: existingDevice.patientId,
            },
          },
          { status: 409 }
        );
      }
    }

    console.log('[Device API] 기기 생성 시도:', deviceData);
    const device = await createDevice(deviceData);
    console.log('[Device API] 기기 생성 성공:', device.id);

    // Simulator 디바이스이고 autoStart가 true인 경우 폴링 시작
    if (device.locationServiceProvider === 'simulator' && device.simulatorConfig?.autoStart !== false) {
      try {
        startPollingForDevice(device);
        console.log('[Device API] Simulator 위치 수집 자동 시작:', device.id);
      } catch (error) {
        console.error('[Device API] Simulator 폴링 시작 실패:', error);
        // 폴링 시작 실패해도 디바이스 생성은 성공으로 처리
      }
    }

    return NextResponse.json({ device }, { status: 201 });
  } catch (error) {
    console.error('[Device API] Create device error:', error);
    console.error('[Device API] Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to create device',
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}

