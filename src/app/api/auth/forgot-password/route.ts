import { NextRequest, NextResponse } from 'next/server';
import { findUserByEmail, createPasswordResetToken } from '@/lib/auth/db';
import type { ForgotPasswordRequest } from '@/lib/auth/types';

/**
 * 비밀번호 재설정 요청
 * POST /api/auth/forgot-password
 */
export async function POST(request: NextRequest) {
  try {
    const body: ForgotPasswordRequest = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: '이메일을 입력해주세요.' },
        { status: 400 }
      );
    }

    // 사용자 확인
    const user = await findUserByEmail(email);
    
    // 보안상 사용자가 없어도 성공 메시지 반환 (이메일 열거 공격 방지)
    if (!user) {
      console.log(`[ForgotPassword] 사용자를 찾을 수 없음: ${email}`);
      return NextResponse.json({
        message: '이메일로 비밀번호 재설정 링크를 전송했습니다.',
      });
    }

    // 토큰 생성
    const token = await createPasswordResetToken(user.id, user.email);
    
    // 개발 환경에서는 콘솔에 토큰 출력
    if (process.env.NODE_ENV === 'development') {
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/reset-password?token=${token}`;
      console.log('\n📧 [비밀번호 재설정]');
      console.log(`이메일: ${user.email}`);
      console.log(`토큰: ${token}`);
      console.log(`재설정 링크: ${resetUrl}`);
      console.log('(개발 환경에서는 실제 이메일을 전송하지 않습니다.)\n');
    } else {
      // 프로덕션 환경에서는 실제 이메일 전송
      // TODO: 이메일 서비스 연동 (예: SendGrid, AWS SES 등)
      console.log(`[ForgotPassword] 프로덕션 환경: ${user.email}로 비밀번호 재설정 링크 전송 필요`);
    }

    return NextResponse.json({
      message: '이메일로 비밀번호 재설정 링크를 전송했습니다.',
    });
  } catch (error) {
    console.error('[ForgotPassword] 에러:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '비밀번호 재설정 요청 실패',
      },
      { status: 500 }
    );
  }
}

