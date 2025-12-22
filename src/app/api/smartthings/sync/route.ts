/**
 * SmartThings 기기 동기화 API
 * POST /api/smartthings/sync
 * 
 * 수동 동기화 또는 백그라운드 서비스에서 호출
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { syncDevices, syncDeviceLocation } from '@/lib/smartthings/sync';

export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const token = authHeader.substring(7);
    let payload;
    try {
      payload = await verifyAccessToken(token);
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }
    
    const userId = payload.userId;
    const body = await request.json().catch(() => ({}));
    const deviceId = body.deviceId; // 특정 기기만 동기화할 경우
    
    // 동기화 실행
    if (deviceId) {
      await syncDeviceLocation(userId, deviceId);
      return NextResponse.json({
        success: true,
        message: `Device ${deviceId} synced successfully`,
      });
    } else {
      await syncDevices(userId);
      return NextResponse.json({
        success: true,
        message: 'All devices synced successfully',
      });
    }
  } catch (error) {
    console.error('[SmartThings Sync API] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Sync failed',
      },
      { status: 500 }
    );
  }
}

