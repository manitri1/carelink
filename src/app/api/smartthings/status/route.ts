/**
 * SmartThings 연결 상태 조회
 * GET /api/smartthings/status
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { getSmartThingsToken } from '@/lib/smartthings/db';
import { isTokenExpired } from '@/lib/smartthings/auth';

export async function GET(request: NextRequest) {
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
    
    // SmartThings 토큰 조회
    const smartThingsToken = await getSmartThingsToken(userId);
    
    if (!smartThingsToken) {
      return NextResponse.json(
        { connected: false },
        { status: 404 }
      );
    }
    
    // 토큰 만료 확인
    const expired = isTokenExpired(smartThingsToken);
    
    return NextResponse.json({
      connected: !expired,
      expiresAt: smartThingsToken.expiresAt.toISOString(),
    });
  } catch (error) {
    console.error('[SmartThings Status] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to fetch status',
      },
      { status: 500 }
    );
  }
}

