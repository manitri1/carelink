import type { User, RegisterRequest, PasswordResetToken } from './types';
import { UserRole } from './types';
import { hashPassword } from './password';
import crypto from 'crypto';

// 임시 인메모리 데이터베이스 (Supabase 미사용 시)
const users: Map<string, User & { password: string }> = new Map();
const passwordResetTokens: Map<string, PasswordResetToken> = new Map();

// 개발 환경에서 테스트 계정 자동 생성 플래그
let isInitialized = false;

export async function createUser(data: RegisterRequest): Promise<User> {
  const id = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const hashedPassword = await hashPassword(data.password);

  const user: User & { password: string } = {
    id,
    email: data.email,
    name: data.name,
    role: data.role || UserRole.USER,
    password: hashedPassword,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  users.set(id, user);

  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function findUserByEmail(email: string): Promise<(User & { password: string }) | null> {
  for (const user of users.values()) {
    if (user.email === email) {
      return user;
    }
  }
  return null;
}

export async function findUserById(id: string): Promise<User | null> {
  const user = users.get(id);
  if (!user) return null;

  const { password, ...userWithoutPassword } = user;
  return userWithoutPassword;
}

export async function updateUser(
  id: string,
  updates: Partial<Omit<User, 'id' | 'createdAt'>>
): Promise<User | null> {
  const user = users.get(id);
  if (!user) return null;

  const updatedUser = {
    ...user,
    ...updates,
    updatedAt: new Date(),
  };

  users.set(id, updatedUser);

  const { password, ...userWithoutPassword } = updatedUser;
  return userWithoutPassword;
}

export async function deleteUser(id: string): Promise<boolean> {
  return users.delete(id);
}

export async function getAllUsers(): Promise<User[]> {
  return Array.from(users.values()).map(({ password, ...user }) => user);
}

// 비밀번호 재설정 토큰 생성
export async function createPasswordResetToken(userId: string, email: string): Promise<string> {
  // 기존 토큰이 있으면 삭제
  for (const [token, tokenData] of passwordResetTokens.entries()) {
    if (tokenData.userId === userId && !tokenData.used) {
      passwordResetTokens.delete(token);
    }
  }

  // 새 토큰 생성 (32바이트 랜덤 문자열)
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date();
  expiresAt.setHours(expiresAt.getHours() + 1); // 1시간 후 만료

  passwordResetTokens.set(token, {
    token,
    userId,
    email,
    expiresAt,
    used: false,
  });

  return token;
}

// 비밀번호 재설정 토큰 조회
export async function findPasswordResetToken(token: string): Promise<PasswordResetToken | null> {
  const tokenData = passwordResetTokens.get(token);
  
  if (!tokenData) {
    return null;
  }

  // 만료된 토큰 삭제
  if (tokenData.expiresAt < new Date()) {
    passwordResetTokens.delete(token);
    return null;
  }

  // 이미 사용된 토큰
  if (tokenData.used) {
    return null;
  }

  return tokenData;
}

// 비밀번호 재설정 토큰 사용 처리
export async function markPasswordResetTokenAsUsed(token: string): Promise<void> {
  const tokenData = passwordResetTokens.get(token);
  if (tokenData) {
    tokenData.used = true;
    passwordResetTokens.set(token, tokenData);
  }
}

// 사용자 비밀번호 업데이트
export async function updateUserPassword(userId: string, newPassword: string): Promise<boolean> {
  const user = users.get(userId);
  if (!user) {
    return false;
  }

  const hashedPassword = await hashPassword(newPassword);
  user.password = hashedPassword;
  user.updatedAt = new Date();
  users.set(userId, user);

  return true;
}

// 개발 환경에서 테스트 계정 자동 생성
export async function initializeTestAccounts(): Promise<void> {
  if (process.env.NODE_ENV !== 'development' || typeof window !== 'undefined') {
    console.log('[Init] 개발 환경이 아니거나 클라이언트 사이드입니다.');
    return;
  }

  try {
    // 항상 실제 사용자 존재 여부를 확인 (isInitialized 플래그는 신뢰하지 않음)
    const existingUser = await findUserByEmail('caregiver@test.com');
    if (existingUser) {
      console.log('[Init] 테스트 계정이 이미 존재합니다.');
      if (!isInitialized) {
        isInitialized = true;
      }
      return;
    }

    // 사용자가 없으면 항상 생성 (isInitialized 플래그와 무관)
    console.log('🔧 개발 환경: 테스트 계정 생성 중...');
    console.log(`[Init] 현재 사용자 수: ${users.size}`);
    if (isInitialized) {
      console.log('[Init] isInitialized가 true이지만 사용자가 없어서 계정을 다시 생성합니다.');
    }
    
    const testAccounts: RegisterRequest[] = [
      {
        email: 'caregiver@test.com',
        password: 'Test1234!@',
        name: '보호자 테스트',
        role: UserRole.CAREGIVER,
      },
      {
        email: 'operator@test.com',
        password: 'Test1234!@',
        name: '관제요원 테스트',
        role: UserRole.OPERATOR,
      },
      {
        email: 'user@test.com',
        password: 'Test1234!@',
        name: '일반사용자 테스트',
        role: UserRole.USER,
      },
    ];

    for (const account of testAccounts) {
      try {
        const createdUser = await createUser(account);
        console.log(`✅ ${account.role} 계정 생성: ${account.email} (ID: ${createdUser.id})`);
      } catch (error) {
        console.error(`❌ ${account.email} 계정 생성 실패:`, error);
        if (error instanceof Error) {
          console.error(`   오류 메시지: ${error.message}`);
          console.error(`   스택: ${error.stack}`);
        }
      }
    }
    
    console.log(`[Init] 생성 후 사용자 수: ${users.size}`);
    console.log('\n📋 테스트 계정 정보:');
    console.log('보호자: caregiver@test.com / Test1234!@');
    console.log('관제요원: operator@test.com / Test1234!@');
    console.log('일반사용자: user@test.com / Test1234!@\n');
    
    isInitialized = true;
  } catch (error) {
    console.error('테스트 계정 초기화 오류:', error);
    // 오류가 발생해도 isInitialized를 true로 설정하지 않음
  }
}

