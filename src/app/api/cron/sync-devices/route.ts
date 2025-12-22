/**
 * Vercel Cron Job: SmartThings 기기 동기화
 * 
 * Vercel Cron 설정 (vercel.json):
 * {
 *   "crons": [{
 *     "path": "/api/cron/sync-devices",
 *     "schedule": "*/30 * * * * *"  // 30초마다 실행
 *   }]
 * }
 * 
 * 또는 node-cron을 사용하는 경우 별도 서비스로 실행
 */

import { NextRequest, NextResponse } from 'next/server';
import { syncDevices } from '@/lib/smartthings/sync';
import { findDevicesByUserId } from '@/lib/location/db';
import { getSmartThingsToken } from '@/lib/smartthings/db';

/**
 * Cron Job 인증 (Vercel Cron Secret)
 */
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  if (!cronSecret) {
    // 개발 환경에서는 인증 생략 가능
    return process.env.NODE_ENV === 'development';
  }
  
  return authHeader === `Bearer ${cronSecret}`;
}

export async function GET(request: NextRequest) {
  try {
    // Cron 인증 확인
    if (!verifyCronSecret(request)) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    console.log('[Cron Sync] Starting device sync job');
    
    // 모든 사용자의 등록된 기기 조회
    // TODO: 실제로는 사용자별로 그룹화하여 처리
    // 현재는 간단히 모든 기기를 조회하여 처리
    
    // SmartThings 토큰이 있는 사용자만 동기화
    // 실제 구현 시 사용자 목록을 조회하고 각 사용자별로 동기화
    
    // 예시: 특정 사용자 ID로 테스트 (실제로는 모든 사용자 순회)
    const testUserId = process.env.TEST_USER_ID;
    
    if (!testUserId) {
      console.log('[Cron Sync] No test user ID configured, skipping');
      return NextResponse.json({
        success: true,
        message: 'No users to sync (test mode)',
      });
    }
    
    // 토큰 확인
    const token = await getSmartThingsToken(testUserId);
    if (!token) {
      console.log(`[Cron Sync] No SmartThings token for user ${testUserId}, skipping`);
      return NextResponse.json({
        success: true,
        message: 'No SmartThings token found',
      });
    }
    
    // 동기화 실행
    await syncDevices(testUserId);
    
    console.log('[Cron Sync] Device sync completed');
    
    return NextResponse.json({
      success: true,
      message: 'Device sync completed',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[Cron Sync] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Sync failed',
      },
      { status: 500 }
    );
  }
}

