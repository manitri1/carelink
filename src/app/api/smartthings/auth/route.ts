/**
 * SmartThings OAuth 인증 시작
 * GET /api/smartthings/auth
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthorizationUrl } from '@/lib/smartthings/auth';
import { verifyAccessToken } from '@/lib/auth/jwt';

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
    
    // 상태값 생성 (CSRF 방지)
    const state = `${payload.userId}-${Date.now()}`;
    
    // OAuth 인증 URL 생성
    let authUrl;
    try {
      authUrl = getAuthorizationUrl(state);
    } catch (configError) {
      console.error('[SmartThings Auth] Configuration error:', configError);
      const errorMessage = configError instanceof Error 
        ? configError.message 
        : 'SmartThings configuration error';
      
      // 환경 변수 누락인 경우 503 (Service Unavailable) 반환
      if (errorMessage.includes('not configured')) {
        return NextResponse.json(
          {
            error: 'SmartThings 서비스가 설정되지 않았습니다. 관리자에게 문의하세요.',
            details: errorMessage,
          },
          { status: 503 }
        );
      }
      
      throw configError; // 다른 에러는 상위 catch로 전달
    }
    
    return NextResponse.json({
      authUrl,
      state,
    });
  } catch (error) {
    console.error('[SmartThings Auth] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to generate auth URL',
      },
      { status: 500 }
    );
  }
}

