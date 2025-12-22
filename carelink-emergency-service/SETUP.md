# CareLink Emergency Service - 설정 가이드

## 빠른 시작

### 1. 의존성 설치

```bash
npm install
```

### 2. 데이터베이스 마이그레이션

Supabase 대시보드에서 SQL Editor를 열고 다음 마이그레이션 파일을 실행하세요:

**파일 경로:** `../../supabase/migrations/20251115000001_create_emergency_reports.sql`

또는 Supabase CLI를 사용하는 경우:

```bash
supabase db push
```

### 3. 환경 변수 설정

`.env.example` 파일을 복사하여 `.env.local` 파일을 생성하세요:

```bash
# Windows PowerShell
Copy-Item .env.example .env.local

# Linux/Mac
cp .env.example .env.local
```

`.env.local` 파일을 편집하여 다음 값들을 설정하세요:

#### 필수 설정

- `SUPABASE_URL`: Supabase 프로젝트 URL
- `SUPABASE_KEY`: Supabase Anon Key
- `REDIS_URL`: Redis 서버 URL (기본값: `redis://localhost:6379`)

#### 선택 설정

- `CONTROL_CENTER_API_URL`: 관제센터 API URL (자동 신고 기능 사용 시)
- `CONTROL_CENTER_API_KEY`: 관제센터 API Key
- `AUTO_REPORT_ENABLED`: 자동 신고 활성화 여부 (기본값: `true`)
- `AUTO_REPORT_RISK_THRESHOLD`: 자동 신고 위험 점수 임계값 (기본값: `0.8`)

### 4. 서버 실행

```bash
# 개발 서버
npm run dev

# 프로덕션 빌드
npm run build
npm start
```

서버는 `http://localhost:3002`에서 실행됩니다.

## 환경 변수 상세 설명

### 애플리케이션 설정

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `APP_NAME` | 애플리케이션 이름 | `CareLink Emergency Service` |
| `APP_VERSION` | 애플리케이션 버전 | `1.0.0` |
| `PORT` | 서버 포트 | `3002` |

### 데이터베이스 설정

| 변수 | 설명 | 필수 |
|------|------|------|
| `DATABASE_URL` | PostgreSQL 연결 URL | 선택 |
| `SUPABASE_URL` | Supabase 프로젝트 URL | 필수 |
| `SUPABASE_KEY` | Supabase Anon Key | 필수 |

### Redis 설정

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `REDIS_URL` | Redis 서버 URL | `redis://localhost:6379` |
| `REDIS_DB` | Redis 데이터베이스 번호 | `0` |

### 관제센터 API 설정

| 변수 | 설명 | 필수 |
|------|------|------|
| `CONTROL_CENTER_API_URL` | 관제센터 API URL | 선택 |
| `CONTROL_CENTER_API_KEY` | 관제센터 API Key | 선택 |

### 자동 신고 설정

| 변수 | 설명 | 기본값 |
|------|------|--------|
| `AUTO_REPORT_ENABLED` | 자동 신고 활성화 여부 | `true` |
| `AUTO_REPORT_RISK_THRESHOLD` | 자동 신고 위험 점수 임계값 | `0.8` |

## 문제 해결

### Redis 연결 실패

Redis 서버가 실행 중인지 확인하세요:

```bash
# Windows
redis-cli ping

# Linux/Mac
redis-cli ping
```

응답으로 `PONG`이 오면 정상입니다.

### 데이터베이스 연결 실패

1. Supabase URL과 Key가 올바른지 확인하세요.
2. Supabase 프로젝트가 활성화되어 있는지 확인하세요.
3. 네트워크 연결을 확인하세요.

### 이벤트 구독이 작동하지 않음

1. Redis 서버가 실행 중인지 확인하세요.
2. `REDIS_URL` 환경 변수가 올바른지 확인하세요.
3. 서버 로그에서 에러 메시지를 확인하세요.

## 다음 단계

설정이 완료되면 다음을 확인하세요:

1. 헬스 체크: `GET http://localhost:3002/api/v1/health`
2. 이벤트 구독자 초기화: `GET http://localhost:3002/api/init`
3. API 테스트: [API 명세서](./docs/API_SPECIFICATION.md) 참고

