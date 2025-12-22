/**
 * 테스트 계정 생성 스크립트
 * 
 * 사용법:
 * npx tsx scripts/create-test-account.ts
 * 
 * 또는 개발 서버에서 직접 실행:
 * node --loader ts-node/esm scripts/create-test-account.ts
 */

import { createUser } from '../src/lib/auth/db';
import { UserRole } from '../src/lib/auth/types';

async function createTestAccounts() {
  console.log('테스트 계정 생성 중...\n');

  const testAccounts = [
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
      const user = await createUser(account);
      console.log(`✅ ${user.role} 계정 생성 완료:`);
      console.log(`   이메일: ${user.email}`);
      console.log(`   이름: ${user.name}`);
      console.log(`   비밀번호: ${account.password}`);
      console.log('');
    } catch (error) {
      console.error(`❌ ${account.email} 계정 생성 실패:`, error);
    }
  }

  console.log('테스트 계정 생성 완료!');
  console.log('\n=== 테스트 계정 정보 ===');
  console.log('보호자 계정:');
  console.log('  이메일: caregiver@test.com');
  console.log('  비밀번호: Test1234!@');
  console.log('\n관제요원 계정:');
  console.log('  이메일: operator@test.com');
  console.log('  비밀번호: Test1234!@');
  console.log('\n일반사용자 계정:');
  console.log('  이메일: user@test.com');
  console.log('  비밀번호: Test1234!@');
}

// 스크립트 직접 실행 시
if (require.main === module) {
  createTestAccounts().catch(console.error);
}

export { createTestAccounts };

