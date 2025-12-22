# Supabase 설정 가이드

## 1. Supabase 프로젝트 생성

1. [Supabase](https://supabase.com)에 접속하여 계정 생성
2. 새 프로젝트 생성
3. 프로젝트 설정에서 다음 정보 확인:
   - Project URL
   - API Keys (anon/public key)
   - Service Role Key (서버 사이드에서만 사용)

## 2. 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 생성하고 다음 내용을 추가하세요:

```env
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# JWT 설정
JWT_SECRET=your_jwt_secret_key_here
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here
```

## 3. 데이터베이스 마이그레이션

Supabase 대시보드에서 SQL Editor를 열고 다음 마이그레이션을 실행하세요:

1. `supabase/migrations/001_initial_schema.sql` 파일의 내용을 복사
2. Supabase SQL Editor에 붙여넣기
3. 실행 (Run)

또는 Supabase CLI를 사용하는 경우:

```bash
supabase db push
```

## 4. 테스트 계정 생성 (선택사항)

개발 환경에서 테스트 계정을 자동으로 생성하려면:

1. Supabase 대시보드에서 SQL Editor 열기
2. 다음 SQL 실행:

```sql
-- 테스트 계정 생성 (비밀번호: Test1234!@)
-- bcrypt 해시는 별도로 생성 필요
INSERT INTO users (email, name, password_hash, role) VALUES
  ('caregiver@test.com', '보호자 테스트', '$2a$10$...', 'caregiver'),
  ('operator@test.com', '관제요원 테스트', '$2a$10$...', 'operator'),
  ('user@test.com', '일반사용자 테스트', '$2a$10$...', 'user');
```

## 5. RLS (Row Level Security) 확인

Supabase 대시보드에서:
1. Authentication → Policies 확인
2. 각 테이블의 RLS 정책이 올바르게 설정되었는지 확인

## 6. API 키 확인

Supabase 대시보드에서:
1. Settings → API
2. Project URL과 anon/public key 확인
3. Service Role Key는 서버 사이드에서만 사용 (클라이언트에 노출 금지)

## 주의사항

- `.env.local` 파일은 `.gitignore`에 포함되어 있어야 합니다
- Service Role Key는 절대 클라이언트 사이드에서 사용하지 마세요
- 프로덕션 환경에서는 RLS 정책을 더 엄격하게 설정하세요

