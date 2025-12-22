import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { category, subject, email, message } = body;

    // 입력 검증
    if (!category || !subject || !email || !message) {
      return NextResponse.json(
        { error: '모든 필드를 입력해주세요.' },
        { status: 400 }
      );
    }

    // 이메일 형식 검증
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: '올바른 이메일 주소를 입력해주세요.' },
        { status: 400 }
      );
    }

    // TODO: 실제 이메일 전송 로직 구현
    // 예: 이메일 서비스 API 호출, 데이터베이스 저장 등
    
    console.log('[Support Contact] 문의 접수:', {
      category,
      subject,
      email,
      message: message.substring(0, 100) + '...',
      timestamp: new Date().toISOString(),
    });

    // 성공 응답
    return NextResponse.json(
      {
        success: true,
        message: '문의가 성공적으로 접수되었습니다.',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Support Contact] 오류:', error);
    return NextResponse.json(
      {
        error: '문의를 처리하는 중 오류가 발생했습니다.',
      },
      { status: 500 }
    );
  }
}

