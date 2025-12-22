/**
 * SmartThings 연결 해제
 * POST /api/smartthings/disconnect
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { deleteSmartThingsToken } from '@/lib/smartthings/db';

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
    
    // SmartThings 토큰 삭제
    await deleteSmartThingsToken(userId);
    
    console.log('[SmartThings Disconnect] Token deleted for user:', userId);
    
    return NextResponse.json({
      success: true,
      message: 'SmartThings connection disconnected',
    });
  } catch (error) {
    console.error('[SmartThings Disconnect] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Disconnect failed',
      },
      { status: 500 }
    );
  }
}

