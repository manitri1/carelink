import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail, createUser } from '@/lib/auth/db';
import { validatePassword } from '@/lib/auth/password';
import { generateAccessToken, generateRefreshToken } from '@/lib/auth/jwt';
import type { RegisterRequest, AuthResponse } from '@/lib/auth/types';

export async function POST(request: NextRequest) {
  try {
    const body: RegisterRequest = await request.json();
    const { email, password, name, role } = body;

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: '이메일, 비밀번호, 이름을 모두 입력해주세요.' },
        { status: 400 }
      );
    }

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return NextResponse.json(
        { error: '이미 등록된 이메일입니다.' },
        { status: 409 }
      );
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: '비밀번호 검증 실패', details: passwordValidation.errors },
        { status: 400 }
      );
    }

    const user = await createUser({
      email,
      password,
      name,
      role: role,
    });

    const tokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    const accessToken = await generateAccessToken(tokenPayload);
    const refreshToken = await generateRefreshToken(tokenPayload);

    const response: AuthResponse = {
      user,
      token: accessToken,
      refreshToken,
    };

    // 서버 사이드에서 쿠키 설정 (미들웨어에서 사용)
    const nextResponse = NextResponse.json(response, { status: 201 });
    nextResponse.cookies.set('auth-token', accessToken, {
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      sameSite: 'lax',
      httpOnly: false, // 클라이언트에서도 읽을 수 있도록
      secure: process.env.NODE_ENV === 'production',
    });

    return nextResponse;
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { error: '회원가입 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

