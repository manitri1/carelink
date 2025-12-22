import { createServerClient } from '@/lib/supabase/server';
import type { User, RegisterRequest, PasswordResetToken } from './types';
import { UserRole } from './types';
import { hashPassword, comparePassword } from './password';
import crypto from 'crypto';

const supabase = createServerClient();

// Supabase를 사용하지 않을 때를 위한 인메모리 토큰 저장소
// 실제 프로덕션에서는 password_reset_tokens 테이블을 사용해야 함
const passwordResetTokens: Map<string, PasswordResetToken> = new Map();

export async function createUser(data: RegisterRequest): Promise<User> {
  const hashedPassword = await hashPassword(data.password);

  const { data: userData, error } = await supabase
    .from('users')
    .insert({
      email: data.email,
      name: data.name,
      password_hash: hashedPassword,
      role: data.role || UserRole.USER,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`사용자 생성 실패: ${error.message}`);
  }

  return {
    id: userData.id,
    email: userData.email,
    name: userData.name,
    role: userData.role as UserRole,
    createdAt: new Date(userData.created_at),
    updatedAt: new Date(userData.updated_at),
  };
}

export async function findUserByEmail(email: string): Promise<(User & { password: string }) | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .maybeSingle(); // .single() 대신 .maybeSingle() 사용 (0개일 때 null 반환)

    if (error) {
      // HTML 응답 감지 (에러 페이지)
      if (typeof error.message === 'string' && error.message.includes('<!DOCTYPE html>')) {
        console.error('[DB] Supabase 서버가 다운되었습니다 (Error 521)');
        console.error('[DB] Supabase 프로젝트 상태를 확인하세요:');
        console.error('  1. Supabase 대시보드에서 프로젝트 상태 확인');
        console.error('  2. 프로젝트가 일시 중지되었는지 확인');
        console.error('  3. 프로젝트를 재활성화하거나 새 프로젝트 생성');
        console.error('  4. 임시로 인메모리 DB를 사용하려면 환경 변수를 제거하세요');
        return null; // null 반환하여 사용자가 없다고 처리
      }
      
      // Cloudflare 521 에러 감지
      if (typeof error.message === 'string' && 
          (error.message.includes('521') || 
           error.message.includes('Web server is down') ||
           error.message.includes('Error code 521'))) {
        console.error('[DB] Supabase 서버가 다운되었습니다 (Error 521)');
        console.error('[DB] Supabase 프로젝트 상태를 확인하세요:');
        console.error('  1. Supabase 대시보드에서 프로젝트 상태 확인');
        console.error('  2. 프로젝트가 일시 중지되었는지 확인');
        console.error('  3. 프로젝트를 재활성화하거나 새 프로젝트 생성');
        console.error('  4. 임시로 인메모리 DB를 사용하려면 환경 변수를 제거하세요');
        return null;
      }
      
      // 상세한 에러 정보 로깅
      console.error('[DB] findUserByEmail 에러:', {
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      
      // 테이블이 없을 때 (relation does not exist)
      if (error.message?.includes('relation') || error.message?.includes('does not exist')) {
        console.error('[DB] users 테이블이 존재하지 않습니다. 마이그레이션을 실행하세요.');
        throw new Error('데이터베이스 테이블이 없습니다. 마이그레이션을 실행해주세요.');
      }
      
      // PGRST116은 .maybeSingle() 사용 시 발생하지 않지만, 혹시 모르니 처리
      if (error.code === 'PGRST116') {
        // details에 "0 rows"가 있으면 사용자가 없는 것이므로 null 반환
        if (error.details?.includes('0 rows')) {
          return null;
        }
        // 그 외의 경우는 테이블 문제일 수 있음
        console.error('[DB] users 테이블 접근 문제:', error.message);
        throw new Error('데이터베이스 테이블이 없습니다. 마이그레이션을 실행해주세요.');
      }
      
      // RLS 정책 문제일 수 있음
      if (error.code === '42501' || error.message?.includes('permission denied') || error.message?.includes('RLS')) {
        console.error('[DB] RLS 정책 문제: 서비스 역할 키가 필요할 수 있습니다.');
        console.error('[DB] .env.local에 SUPABASE_SERVICE_ROLE_KEY를 설정하세요.');
        throw new Error('데이터베이스 접근 권한이 없습니다. RLS 정책을 확인하거나 서비스 역할 키를 설정하세요.');
      }
      
      return null;
    }

    if (!data) {
      return null;
    }

    return {
      id: data.id,
      email: data.email,
      name: data.name,
      role: data.role as UserRole,
      password: data.password_hash,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at),
    };
  } catch (error) {
    // 네트워크 에러 감지 및 처리
    if (error instanceof Error && 
        (error.message.includes('fetch failed') || 
         error.message.includes('TypeError') ||
         error.name === 'TypeError')) {
      console.error('[DB] Supabase 연결 실패:', {
        message: error.message,
        supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ? '설정됨' : '미설정',
        supabaseKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '설정됨' : '미설정',
      });
      
      // 개발 환경에서는 더 자세한 정보 제공
      if (process.env.NODE_ENV === 'development') {
        console.error('[DB] 해결 방법:');
        console.error('  1. .env.local 파일에 NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_ANON_KEY 확인');
        console.error('  2. Supabase 프로젝트가 활성화되어 있는지 확인');
        console.error('  3. 네트워크 연결 확인');
        console.error('  4. 인메모리 DB를 사용하려면 환경 변수를 제거하세요');
      }
      
      // 네트워크 에러는 null 반환 (사용자가 없다고 처리)
      return null;
    }
    
    console.error('[DB] findUserByEmail 예외:', error);
    if (error instanceof Error && error.message.includes('마이그레이션')) {
      throw error;
    }
    return null;
  }
}

export async function findUserById(id: string): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('id, email, name, role, created_at, updated_at')
    .eq('id', id)
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    name: data.name,
    role: data.role as UserRole,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function updateUser(
  id: string,
  updates: Partial<Omit<User, 'id' | 'createdAt'>>
): Promise<User | null> {
  const updateData: any = {};
  
  if (updates.email) updateData.email = updates.email;
  if (updates.name) updateData.name = updates.name;
  if (updates.role) updateData.role = updates.role;

  const { data, error } = await supabase
    .from('users')
    .update(updateData)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    return null;
  }

  return {
    id: data.id,
    email: data.email,
    name: data.name,
    role: data.role as UserRole,
    createdAt: new Date(data.created_at),
    updatedAt: new Date(data.updated_at),
  };
}

export async function deleteUser(id: string): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .delete()
    .eq('id', id);

  return !error;
}

export async function getAllUsers(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('id, email, name, role, created_at, updated_at');

  if (error || !data) {
    return [];
  }

  return data.map((user) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role as UserRole,
    createdAt: new Date(user.created_at),
    updatedAt: new Date(user.updated_at),
  }));
}

// 개발 환경에서 테스트 계정 자동 생성
export async function initializeTestAccounts(): Promise<void> {
  if (process.env.NODE_ENV !== 'development' || typeof window !== 'undefined') {
    console.log('[Init] 개발 환경이 아니거나 클라이언트 사이드입니다.');
    return;
  }

  try {
    // Supabase 연결 확인
    const { data: testData, error: testError } = await supabase
      .from('users')
      .select('count')
      .limit(1);

    if (testError) {
      // 상세한 에러 정보 로깅
      console.error('[Init] Supabase 연결 확인 실패:', {
        code: testError.code,
        message: testError.message,
        details: testError.details,
        hint: testError.hint,
      });
      
      if (testError.code === 'PGRST116' || testError.message?.includes('relation') || testError.message?.includes('does not exist')) {
        console.error('❌ [Init] users 테이블이 존재하지 않습니다!');
        console.error('   → Supabase 대시보드에서 마이그레이션을 실행하세요:');
        console.error('   → supabase/migrations/001_initial_schema.sql');
        throw new Error('데이터베이스 설정이 필요합니다. Supabase 마이그레이션을 실행해주세요.');
      }
      
      // RLS 정책 문제일 수 있음
      if (testError.code === '42501' || testError.message?.includes('permission denied') || testError.message?.includes('RLS')) {
        console.error('❌ [Init] RLS 정책 문제: 서비스 역할 키가 필요합니다!');
        console.error('   → .env.local에 SUPABASE_SERVICE_ROLE_KEY를 설정하세요.');
        console.error('   → Supabase Dashboard → Settings → API → service_role key');
        throw new Error('데이터베이스 접근 권한이 없습니다. RLS 정책을 확인하거나 서비스 역할 키를 설정하세요.');
      }
      
      throw new Error(`데이터베이스 연결 실패: ${testError.message} (코드: ${testError.code})`);
    }

    // 기존 테스트 계정 확인
    try {
      const existingUser = await findUserByEmail('caregiver@test.com');
      if (existingUser) {
        console.log('[Init] 테스트 계정이 이미 존재합니다.');
        return;
      }
    } catch (error) {
      // findUserByEmail에서 마이그레이션 에러가 발생한 경우 재throw
      if (error instanceof Error && error.message.includes('마이그레이션')) {
        throw error;
      }
      // 다른 에러는 무시하고 계속 진행
    }

    console.log('🔧 개발 환경: 테스트 계정 생성 중...');
    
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
        }
      }
    }
    
    console.log('\n📋 테스트 계정 정보:');
    console.log('보호자: caregiver@test.com / Test1234!@');
    console.log('관제요원: operator@test.com / Test1234!@');
    console.log('일반사용자: user@test.com / Test1234!@\n');
  } catch (error) {
    console.error('테스트 계정 초기화 오류:', error);
    // 마이그레이션 관련 에러는 재throw하여 상위로 전달
    if (error instanceof Error && 
        (error.message.includes('마이그레이션') || 
         error.message.includes('테이블이 없') ||
         error.message.includes('데이터베이스 설정'))) {
      throw error;
    }
    // 다른 에러는 무시 (테스트 계정 생성 실패는 치명적이지 않음)
  }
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
  try {
    const hashedPassword = await hashPassword(newPassword);
    
    const { error } = await supabase
      .from('users')
      .update({ 
        password_hash: hashedPassword,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      console.error('[DB] 비밀번호 업데이트 실패:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[DB] 비밀번호 업데이트 예외:', error);
    return false;
  }
}

