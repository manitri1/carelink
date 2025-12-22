# CareLink Emergency Service

긴급 신고 및 구조 요청 시스템 (F5)

## 개요

CareLink Emergency Service는 치매 환자의 긴급 상황을 감지하고 관제센터에 신고를 전송하는 서비스입니다.

## 주요 기능

- **긴급 신고 생성 및 관리**: 수동 신고 및 자동 신고 (Geo-fence 이탈, AI 위험 점수)
- **관제센터 API 연동**: REST API를 통한 신고 제출 및 상태 추적
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 이벤트 구독 및 발행
- **신고 상태 관리**: 대기, 제출, 진행 중, 완료, 취소 상태 추적

## 기술 스택

- **프레임워크**: Next.js 14+ (App Router)
- **언어**: TypeScript
- **데이터베이스**: PostgreSQL (Supabase)
- **이벤트 버스**: Redis Pub/Sub
- **외부 연동**: 관제센터 API (REST)

## 프로젝트 구조

```
carelink-emergency-service/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── init/              # 이벤트 구독자 초기화
│   │   │   └── v1/
│   │   │       ├── reports/       # 긴급 신고 API
│   │   │       └── health/        # 헬스 체크
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── lib/
│       ├── config.ts              # 설정 관리
│       ├── emergency/
│       │   ├── db.ts              # 데이터베이스 연동
│       │   └── control-center.ts  # 관제센터 API 연동
│       ├── events/
│       │   └── subscriber.ts      # 이벤트 구독자
│       └── types/
│           ├── events.ts          # 이벤트 타입
│           └── emergency.ts       # 긴급 신고 타입
├── package.json
├── tsconfig.json
└── README.md
```

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 데이터베이스 마이그레이션

Supabase에서 마이그레이션 파일을 실행하세요:

```sql
-- supabase/migrations/20251115000001_create_emergency_reports.sql
```

또는 Supabase 대시보드에서 SQL Editor를 사용하여 마이그레이션을 실행할 수 있습니다.

### 3. 환경 변수 설정

`.env.example` 파일을 참고하여 `.env.local` 파일을 생성하세요:

```bash
# .env.local 파일 생성 (Windows PowerShell)
Copy-Item .env.example .env.local
```

`.env.local` 파일을 편집하여 실제 값으로 변경하세요:

```env
# 앱 설정
APP_NAME=CareLink Emergency Service
APP_VERSION=1.0.0
PORT=3002

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 관제센터 API
CONTROL_CENTER_API_URL=https://api.control-center.example.com
CONTROL_CENTER_API_KEY=your-control-center-api-key

# 자동 신고 설정
AUTO_REPORT_ENABLED=true
AUTO_REPORT_RISK_THRESHOLD=0.8

# 로깅
LOG_LEVEL=INFO
```

### 4. 개발 서버 실행

```bash
npm run dev
```

서버는 `http://localhost:3002`에서 실행됩니다.

### 5. 프로덕션 빌드

```bash
npm run build
npm start
```

## API 엔드포인트

### 긴급 신고 관리

- `GET /api/v1/reports` - 긴급 신고 목록 조회
- `POST /api/v1/reports` - 긴급 신고 생성
- `GET /api/v1/reports/:id` - 긴급 신고 상세 조회
- `PUT /api/v1/reports/:id/status` - 긴급 신고 상태 업데이트
- `POST /api/v1/reports/:id/cancel` - 긴급 신고 취소

### 기타

- `GET /api/v1/health` - 헬스 체크
- `GET /api/init` - 이벤트 구독자 초기화

## 이벤트 구독

서비스는 다음 이벤트를 구독합니다:

- `geofence.exit`: Geo-fence 이탈 이벤트
- `ai.prediction`: AI 예측 이벤트

서비스는 다음 이벤트를 발행합니다:

- `emergency.triggered`: 긴급 신고 발생 이벤트

## 데이터베이스 스키마

긴급 신고 테이블 (`emergency_reports`)이 필요합니다. 

마이그레이션 파일 위치: `../../supabase/migrations/20251115000001_create_emergency_reports.sql`

마이그레이션 파일에는 다음이 포함됩니다:
- `emergency_reports` 테이블 생성
- 인덱스 생성
- RLS (Row Level Security) 정책 설정

## 참고 문서

- [빠른 시작](./docs/QUICK_START.md) - 5분 안에 시작하기
- [실행 가이드](./docs/RUNNING_GUIDE.md) - 상세한 실행 방법
- [시스템 개요](./docs/SYSTEM_OVERVIEW.md) - 아키텍처 및 컴포넌트 설명
- [API 명세서](./docs/API_SPECIFICATION.md) - API 상세 명세
- [테스트 가이드](./docs/TESTING_GUIDE.md) - 테스트 작성 및 실행
- [테스트 데이터셋](./docs/TEST_DATASET.md) - 테스트 데이터 가이드
- [테스트 보고서](./docs/TEST_REPORT.md) - 테스트 결과 리포트
- [설정 가이드](./SETUP.md) - 환경 설정 상세 가이드

