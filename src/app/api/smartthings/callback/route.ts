/**
 * SmartThings OAuth 콜백 처리
 * GET /api/smartthings/callback?code=...&state=...
 */

import { NextRequest, NextResponse } from 'next/server';
import { exchangeCodeForToken } from '@/lib/smartthings/auth';
import { saveSmartThingsToken } from '@/lib/smartthings/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    
    // 에러 처리
    if (error) {
      console.error('[SmartThings Callback] OAuth error:', error);
      return NextResponse.redirect(
        new URL(`/settings?error=${encodeURIComponent(error)}`, request.url)
      );
    }
    
    if (!code) {
      return NextResponse.redirect(
        new URL('/settings?error=missing_code', request.url)
      );
    }
    
    if (!state) {
      return NextResponse.redirect(
        new URL('/settings?error=missing_state', request.url)
      );
    }
    
    // state에서 userId 추출 (형식: userId-timestamp)
    const userId = state.split('-')[0];
    
    if (!userId) {
      return NextResponse.redirect(
        new URL('/settings?error=invalid_state', request.url)
      );
    }
    
    // 인증 코드로 토큰 교환
    const token = await exchangeCodeForToken(code);
    
    // 토큰 저장
    await saveSmartThingsToken(userId, token);
    
    console.log('[SmartThings Callback] Token saved successfully for user:', userId);
    
    // 설정 페이지로 리다이렉트
    return NextResponse.redirect(
      new URL('/settings?smartthings=connected', request.url)
    );
  } catch (error) {
    console.error('[SmartThings Callback] Error:', error);
    return NextResponse.redirect(
      new URL(
        `/settings?error=${encodeURIComponent(
          error instanceof Error ? error.message : 'authentication_failed'
        )}`,
        request.url
      )
    );
  }
}

