# CareLink Geo-fencing Service

Geo-fencing 경보 시스템 (F4)

## 개요

CareLink Geo-fencing Service는 치매 환자의 안전 구역(Geo-fence)을 설정하고, 환자가 설정된 경계를 벗어날 때 즉시 보호자에게 경보를 전송하는 서비스입니다.

## 주요 기능

- **Geo-fence 설정 및 관리**: Circle/Polygon 타입 안전 구역 설정
- **실시간 이탈 감지**: 위치 데이터 수신 시 즉시 경계 이탈 확인 (≤ 2초)
- **경보 알림 전송**: 이탈 감지 시 다중 채널 알림 (푸시, 이메일, SMS)
- **경보 로그 관리**: 모든 경보 이벤트 기록 및 조회
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 이벤트 구독 및 발행

## 기술 스택

- **프레임워크**: Next.js 14+ (App Router)
- **언어**: TypeScript
- **지리 계산**: Turf.js
- **데이터베이스**: PostgreSQL + PostGIS (Supabase)
- **이벤트 버스**: Redis Pub/Sub

## 프로젝트 구조

```
carelink-geofencing-service/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── geofences/     # Geo-fence CRUD API
│   │   │       ├── check/         # 위치 이탈 체크 API
│   │   │       └── alerts/        # 경보 로그 API
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── lib/
│       ├── config.ts              # 설정 관리
│       ├── geofencing/
│       │   ├── engine.ts          # Geo-fencing 엔진
│       │   └── db.ts              # 데이터베이스 연동
│       ├── events/
│       │   └── subscriber.ts      # 이벤트 구독자
│       └── types/
│           ├── events.ts          # 이벤트 타입
│           └── geofence.ts        # Geo-fence 타입
├── package.json
├── tsconfig.json
└── README.md
```

## 설치 및 실행

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 다음 변수를 설정합니다:

```env
# 애플리케이션
APP_NAME=CareLink Geo-fencing Service
APP_VERSION=1.0.0
PORT=3001

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://...
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# Geo-fencing 설정
GEOFENCE_BUFFER_DISTANCE=10
MAX_RESPONSE_TIME=2

# 로깅
LOG_LEVEL=INFO
```

### 3. 개발 서버 실행

```bash
npm run dev
```

서버는 `http://localhost:3001`에서 실행됩니다.

### 4. 프로덕션 빌드

```bash
npm run build
npm start
```

## API 엔드포인트

### Geo-fence 관리

**GET** `/api/v1/geofences?patientId={patientId}` - Geo-fence 목록 조회

**POST** `/api/v1/geofences` - Geo-fence 생성

**GET** `/api/v1/geofences/:id` - Geo-fence 조회

**PUT** `/api/v1/geofences/:id` - Geo-fence 수정

**DELETE** `/api/v1/geofences/:id` - Geo-fence 삭제

### 위치 이탈 체크

**POST** `/api/v1/check` - 위치 이탈 체크

**요청 예시:**
```json
{
  "patientId": "patient-uuid",
  "latitude": 37.5675,
  "longitude": 126.9780,
  "accuracy": 10.0
}
```

**응답 예시:**
```json
{
  "success": true,
  "exited": true,
  "exitedGeofences": [
    {
      "geoFenceId": "geofence-uuid",
      "name": "집",
      "distance": 115.5
    }
  ]
}
```

### 경보 로그

**GET** `/api/v1/alerts?patientId={patientId}&geoFenceId={geoFenceId}&limit=100` - 경보 로그 조회

### 헬스 체크

**GET** `/api/v1/health` - 서비스 상태 확인

## 이벤트 구독

서비스는 Redis Pub/Sub을 통해 다음 이벤트를 구독합니다:

- `location.received`: 위치 데이터 수신 이벤트

다음 이벤트를 발행합니다:

- `geofence.exit`: Geo-fence 이탈 이벤트

## Geo-fence 타입

### Circle 타입

```json
{
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.978, 37.5665]
  },
  "radius": 100
}
```

### Polygon 타입

```json
{
  "type": "polygon",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[
      [126.978, 37.5665],
      [126.979, 37.5665],
      [126.979, 37.5675],
      [126.978, 37.5675],
      [126.978, 37.5665]
    ]]
  }
}
```

## 데이터베이스 스키마

Geo-fence 및 경보 로그는 Supabase에 저장됩니다. 필요한 테이블:

- `geo_fences`: Geo-fence 정보
- `geofence_alerts`: 경보 로그

## 환경 설정

### Anaconda 환경 사용 (권장)

Anaconda를 사용하여 Python 서비스와 함께 테스트하는 경우:

- [Anaconda 환경 설정 가이드](../doc/ANACONDA_ENVIRONMENT_GUIDE.md) - 전체 환경 설정 가이드

### 빠른 시작

```bash
# 의존성 설치
npm install

# 환경 변수 설정
cp .env.example .env.local
# .env.local 파일 편집

# 개발 서버 실행
npm run dev
```

## 참고 문서

### 프로젝트 문서
- [빠른 시작 가이드](./docs/QUICK_START.md) - 5분 안에 시작하기
- [실행 가이드](./docs/RUNNING_GUIDE.md) - 상세한 실행 방법
- [테스트 가이드](./docs/TESTING_GUIDE.md) - 테스트 작성 및 실행

### 시스템 문서
- [시스템 개요 및 상세 설명](./docs/SYSTEM_OVERVIEW.md) - 시스템 아키텍처 및 컴포넌트 상세 설명
- [API 명세서 및 데이터 형식](./docs/API_SPECIFICATION.md) - API 엔드포인트 및 입출력 데이터 형식
- [테스트 데이터셋 가이드](./docs/TEST_DATASET.md) - 테스트 데이터 생성 및 사용 가이드
- [테스트 보고서](./docs/TEST_REPORT.md) - 테스트 개요, 방법, 결과, 분석 및 개선점

### 기타 문서
- [Geo-fencing 경보 시스템 설계](../doc/GEOFENCING_ALERT_DESIGN.md)
- [마이크로서비스 아키텍처 계획](../doc/MICROSERVICES_ARCHITECTURE_PLAN.md)

## 라이선스

Copyright (c) 2025 CareLink Development Team

