import { NextRequest, NextResponse } from 'next/server';
import { getAllUsers, findUserByEmail } from '@/lib/auth/db';

// 개발 환경에서만 사용 가능한 디버그 엔드포인트
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json(
      { error: 'This endpoint is only available in development mode' },
      { status: 403 }
    );
  }

  try {
    const users = await getAllUsers();
    const testUser = await findUserByEmail('caregiver@test.com');

    return NextResponse.json({
      totalUsers: users.length,
      users: users.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
      })),
      testUserExists: testUser !== null,
      testUser: testUser ? {
        email: testUser.email,
        name: testUser.name,
        role: testUser.role,
      } : null,
    });
  } catch (error) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

