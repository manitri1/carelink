import { NextRequest, NextResponse } from 'next/server';
import { verifyRefreshToken, generateAccessToken } from '@/lib/auth/jwt';
import { findUserById } from '@/lib/auth/db';
import type { RefreshTokenRequest } from '@/lib/auth/types';

export async function POST(request: NextRequest) {
  try {
    const body: RefreshTokenRequest = await request.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      return NextResponse.json(
        { error: '리프레시 토큰이 필요합니다.' },
        { status: 400 }
      );
    }

    const payload = await verifyRefreshToken(refreshToken);
    const user = await findUserById(payload.userId);

    if (!user) {
      return NextResponse.json(
        { error: '사용자를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    const newTokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const newAccessToken = await generateAccessToken(newTokenPayload);

    // 서버 사이드에서 쿠키 업데이트
    const nextResponse = NextResponse.json(
      { token: newAccessToken },
      { status: 200 }
    );
    nextResponse.cookies.set('auth-token', newAccessToken, {
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      sameSite: 'lax',
      httpOnly: false,
      secure: process.env.NODE_ENV === 'production',
    });

    return nextResponse;
  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json(
      { error: '토큰 갱신 중 오류가 발생했습니다.' },
      { status: 401 }
    );
  }
}

