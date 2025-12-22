import { NextRequest, NextResponse } from 'next/server';
import {
  findPasswordResetToken,
  markPasswordResetTokenAsUsed,
  updateUserPassword,
} from '@/lib/auth/db';
import { validatePassword } from '@/lib/auth/password';
import type { ResetPasswordRequest } from '@/lib/auth/types';

/**
 * 비밀번호 재설정
 * POST /api/auth/reset-password
 */
export async function POST(request: NextRequest) {
  try {
    const body: ResetPasswordRequest = await request.json();
    const { token, password } = body;

    if (!token || !password) {
      return NextResponse.json(
        { error: '토큰과 새 비밀번호를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 토큰 검증
    const tokenData = await findPasswordResetToken(token);
    if (!tokenData) {
      return NextResponse.json(
        { error: '유효하지 않거나 만료된 토큰입니다.' },
        { status: 400 }
      );
    }

    // 비밀번호 유효성 검사
    const validation = validatePassword(password);
    if (!validation.isValid) {
      return NextResponse.json(
        {
          error: '비밀번호가 요구사항을 만족하지 않습니다.',
          errors: validation.errors,
        },
        { status: 400 }
      );
    }

    // 비밀번호 업데이트
    const success = await updateUserPassword(tokenData.userId, password);
    if (!success) {
      return NextResponse.json(
        { error: '비밀번호 재설정에 실패했습니다.' },
        { status: 500 }
      );
    }

    // 토큰 사용 처리
    await markPasswordResetTokenAsUsed(token);

    console.log(`[ResetPassword] 비밀번호 재설정 완료: ${tokenData.email}`);

    return NextResponse.json({
      message: '비밀번호가 성공적으로 재설정되었습니다.',
    });
  } catch (error) {
    console.error('[ResetPassword] 에러:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '비밀번호 재설정 실패',
      },
      { status: 500 }
    );
  }
}

