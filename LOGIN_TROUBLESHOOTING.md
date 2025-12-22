# 로그인 문제 해결 가이드

## 🔍 문제 진단

로그인이 안 되는 경우 다음을 확인하세요:

### 1. 브라우저 콘솔 확인

개발자 도구(F12) → Console 탭에서 에러 메시지 확인:
- 네트워크 에러
- 인증 에러
- 데이터베이스 에러

### 2. 서버 로그 확인

터미널에서 개발 서버 로그 확인:
- `[Login]`으로 시작하는 로그 메시지
- `[DB]`로 시작하는 데이터베이스 에러
- `[Init]`으로 시작하는 초기화 메시지

## 🛠️ 일반적인 문제와 해결 방법

### 문제 1: "데이터베이스 테이블이 없습니다" 에러

**증상:**
- 콘솔에 "users 테이블이 존재하지 않습니다" 메시지
- 로그인 시 500 에러

**해결:**
1. Supabase 대시보드 접속
2. SQL Editor 열기
3. `supabase/migrations/001_initial_schema.sql` 파일 내용 복사
4. SQL Editor에 붙여넣고 실행

### 문제 2: Supabase 환경 변수 미설정

**증상:**
- 콘솔에 "환경 변수가 설정되지 않았습니다" 경고
- 인메모리 DB 사용 중

**해결:**
1. `.env.local` 파일 확인
2. Supabase 환경 변수 설정:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_key
   ```
3. 개발 서버 재시작

### 문제 3: 테스트 계정이 없음

**증상:**
- "사용자를 찾을 수 없음" 에러
- 로그인 시도 시 401 에러

**해결:**
1. Supabase 마이그레이션 실행 확인
2. 테스트 계정이 자동 생성되는지 확인 (서버 로그)
3. 수동으로 회원가입 페이지에서 계정 생성:
   - `/auth/register` 접속
   - 테스트 계정 정보로 회원가입

### 문제 4: RLS (Row Level Security) 정책 문제

**증상:**
- Supabase에서 데이터 조회 실패
- 권한 에러

**해결:**
1. Supabase 대시보드 → Authentication → Policies 확인
2. `001_initial_schema.sql`의 RLS 정책이 올바르게 적용되었는지 확인
3. 필요시 Service Role Key 사용 (서버 사이드)

### 문제 5: JWT 시크릿 키 문제

**증상:**
- "Invalid or expired token" 에러
- 토큰 생성 실패

**해결:**
1. `.env.local`에 JWT 시크릿 키 설정 확인:
   ```env
   JWT_SECRET=your_secret_key
   JWT_REFRESH_SECRET=your_refresh_secret_key
   ```
2. 키 생성 스크립트 실행:
   ```bash
   node scripts/generate-jwt-secrets.js
   ```
3. 개발 서버 재시작

## 📋 체크리스트

로그인 문제 해결을 위해 다음을 확인하세요:

- [ ] `.env.local` 파일이 프로젝트 루트에 있음
- [ ] Supabase 환경 변수가 올바르게 설정됨
- [ ] JWT 시크릿 키가 설정됨
- [ ] Supabase 마이그레이션이 실행됨
- [ ] 개발 서버가 재시작됨
- [ ] 브라우저 쿠키/로컬스토리지가 초기화됨 (필요시)
- [ ] 서버 로그에 에러가 없음

## 🔧 디버깅 명령어

### 환경 변수 확인
```bash
# Windows PowerShell
Get-Content .env.local

# 확인할 내용:
# - NEXT_PUBLIC_SUPABASE_URL
# - NEXT_PUBLIC_SUPABASE_ANON_KEY
# - SUPABASE_SERVICE_ROLE_KEY
# - JWT_SECRET
# - JWT_REFRESH_SECRET
```

### 서버 로그 확인
터미널에서 다음 로그를 확인:
- `[Login]` - 로그인 프로세스
- `[DB]` - 데이터베이스 작업
- `[Init]` - 초기화 작업
- `[Supabase]` - Supabase 연결

## 📞 추가 도움

문제가 계속되면:
1. 브라우저 콘솔의 전체 에러 메시지 복사
2. 서버 터미널의 로그 복사
3. `.env.local` 파일 내용 확인 (민감 정보 제외)
4. Supabase 대시보드에서 테이블 존재 여부 확인

