import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail, initializeTestAccounts, getAllUsers } from '@/lib/auth/db';
import { comparePassword } from '@/lib/auth/password';
import { generateAccessToken, generateRefreshToken } from '@/lib/auth/jwt';
import type { LoginRequest, AuthResponse } from '@/lib/auth/types';

export async function POST(request: NextRequest) {
  try {
    // 개발 환경에서 테스트 계정 자동 생성
    console.log('[Login] 테스트 계정 초기화 시작...');
    await initializeTestAccounts();
    console.log('[Login] 테스트 계정 초기화 완료');
    
    const body: LoginRequest = await request.json();
    const { email, password } = body;

    console.log(`[Login] 로그인 시도: ${email}`);

    if (!email || !password) {
      return NextResponse.json(
        
        { error: '이메일과 비밀번호를 입력해주세요.' },
        { status: 400 }
      );
    }

    const user = await findUserByEmail(email);
    if (!user) {
      console.error(`[Login] 사용자를 찾을 수 없음: ${email}`);
      // 디버깅을 위해 현재 사용자 목록 출력
      const allUsers = await getAllUsers();
      console.error(`[Login] 현재 등록된 사용자 수: ${allUsers.length}`);
      console.error(`[Login] 등록된 이메일 목록:`, allUsers.map(u => u.email));
      return NextResponse.json(
        { error: '이메일 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      );
    }

    console.log(`[Login] 사용자 찾음: ${user.email}, 역할: ${user.role}`);
    const isPasswordValid = await comparePassword(password, user.password);
    console.log(`[Login] 비밀번호 검증 결과: ${isPasswordValid}`);
    
    if (!isPasswordValid) {
      console.error(`[Login] 비밀번호 불일치: ${email}`);
      return NextResponse.json(
        { error: '이메일 또는 비밀번호가 올바르지 않습니다.' },
        { status: 401 }
      );
    }

    const { password: _, ...userWithoutPassword } = user;

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await generateAccessToken(tokenPayload);
    const refreshToken = await generateRefreshToken(tokenPayload);

    const response: AuthResponse = {
      user: userWithoutPassword,
      token: accessToken,
      refreshToken,
    };

    // 서버 사이드에서 쿠키 설정 (미들웨어에서 사용)
    const nextResponse = NextResponse.json(response, { status: 200 });
    nextResponse.cookies.set('auth-token', accessToken, {
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      sameSite: 'lax',
      httpOnly: false, // 클라이언트에서도 읽을 수 있도록
      secure: process.env.NODE_ENV === 'production',
    });

    console.log('[Login] 쿠키 설정 완료:', accessToken.substring(0, 20) + '...');
    console.log('[Login] 응답 헤더에 쿠키 포함:', nextResponse.headers.get('set-cookie') ? '예' : '아니오');

    return nextResponse;
  } catch (error) {
    console.error('Login error:', error);
    const errorMessage = error instanceof Error ? error.message : '로그인 중 오류가 발생했습니다.';
    
    // 데이터베이스 마이그레이션 필요 에러인 경우
    if (errorMessage.includes('마이그레이션') || errorMessage.includes('테이블이 없')) {
      return NextResponse.json(
        { 
          error: '데이터베이스 설정이 필요합니다. Supabase 마이그레이션을 실행해주세요.',
          details: errorMessage
        },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

