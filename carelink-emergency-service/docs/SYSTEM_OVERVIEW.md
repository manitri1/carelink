# CareLink Emergency Service - 시스템 개요 및 상세 설명

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [아키텍처](#2-아키텍처)
3. [핵심 컴포넌트](#3-핵심-컴포넌트)
4. [데이터 흐름](#4-데이터-흐름)
5. [이벤트 통신](#5-이벤트-통신)
6. [관제센터 연동](#6-관제센터-연동)
7. [성능 및 확장성](#7-성능-및-확장성)
8. [보안 및 개인정보 보호](#8-보안-및-개인정보-보호)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink Emergency Service는 치매 환자의 긴급 상황을 감지하고 관제센터에 신고를 전송하는 실시간 긴급 신고 시스템입니다. Geo-fence 이탈이나 AI 위험 점수 기반으로 자동 신고를 생성하며, 수동 신고도 지원합니다.

### 1.2 핵심 기능

1. **긴급 신고 생성 및 관리**
   - 수동 신고 생성
   - 자동 신고 생성 (Geo-fence 이탈, AI 위험 점수)
   - 신고 상태 관리 (대기, 제출, 진행 중, 완료, 취소)

2. **관제센터 API 연동**
   - REST API를 통한 신고 제출
   - 신고 상태 추적
   - 관제센터 리포트 ID 관리

3. **이벤트 기반 통신**
   - Redis Pub/Sub을 통한 비동기 이벤트 처리
   - `geofence.exit` 이벤트 구독
   - `ai.prediction` 이벤트 구독
   - `emergency.triggered` 이벤트 발행

4. **신고 내역 관리**
   - 신고 목록 조회
   - 신고 상세 조회
   - 신고 상태 업데이트
   - 신고 취소

### 1.3 기술 스택

| 카테고리 | 기술 |
|---------|------|
| **프레임워크** | Next.js 14+ (App Router) |
| **언어** | TypeScript |
| **데이터베이스** | PostgreSQL (Supabase) |
| **이벤트 버스** | Redis Pub/Sub |
| **외부 연동** | REST API (관제센터) |
| **유효성 검증** | Zod |
| **테스트** | Jest |

---

## 2. 아키텍처

### 2.1 전체 아키텍처

```
┌─────────────────────────────────────────┐
│      CareLink 메인 플랫폼                │
│      (Next.js - 포트 3000)               │
└──────────────┬──────────────────────────┘
               │
               │ Redis Pub/Sub
               │
        ┌──────┴──────┐
        │             │
        ▼             ▼
┌──────────────┐  ┌──────────────┐
│ Geo-fencing  │  │  AI Service  │
│  Service     │  │              │
│  (포트 3001) │  │  (포트 8000) │
└──────┬───────┘  └──────┬───────┘
       │                 │
       │ geofence.exit   │ ai.prediction
       │                 │
       └────────┬────────┘
                │
                │ Redis Pub/Sub
                │
┌───────────────▼──────────────────────────┐
│      CareLink Emergency Service         │
│      (Next.js - 포트 3002)               │
│                                         │
│  [이벤트 구독]                           │
│      ├─ geofence.exit                  │
│      └─ ai.prediction                  │
│      ↓                                  │
│  [긴급 신고 생성]                        │
│      ↓                                  │
│  [관제센터 제출]                        │
│      ↓                                  │
│  [이벤트 발행]                           │
│      emergency.triggered                │
└──────────────┬──────────────────────────┘
               │
               │ HTTP REST API
               │
┌──────────────▼──────────────────────────┐
│         관제센터 API                     │
│      (외부 시스템)                       │
└─────────────────────────────────────────┘
```

### 2.2 서비스 간 통신

```
[위치 데이터 수신]
    ↓
[Geo-fencing Service]
    ↓ (geofence.exit 이벤트)
[Emergency Service]
    ↓ (긴급 신고 생성)
[관제센터 API]
    ↓ (신고 제출)
[Emergency Service]
    ↓ (emergency.triggered 이벤트)
[메인 플랫폼 / 다른 서비스]
```

---

## 3. 핵심 컴포넌트

### 3.1 API Layer

**위치:** `src/app/api/v1/`

**기능:**
- 긴급 신고 CRUD 작업
- 신고 상태 관리
- 헬스 체크

**주요 엔드포인트:**
- `/reports`: 긴급 신고 목록 조회 및 생성
- `/reports/:id`: 긴급 신고 상세 조회
- `/reports/:id/status`: 신고 상태 업데이트
- `/reports/:id/cancel`: 신고 취소
- `/health`: 헬스 체크

### 3.2 Database Layer

**위치:** `src/lib/emergency/db.ts`

**기능:**
- 긴급 신고 CRUD 작업
- Supabase 클라이언트 관리

**주요 함수:**
- `createEmergencyReport()`: 긴급 신고 생성
- `findEmergencyReportById()`: 신고 조회 (ID로)
- `findEmergencyReports()`: 신고 목록 조회
- `updateEmergencyReportStatus()`: 신고 상태 업데이트
- `cancelEmergencyReport()`: 신고 취소

### 3.3 Control Center Integration

**위치:** `src/lib/emergency/control-center.ts`

**기능:**
- 관제센터 API 연동
- 신고 제출 및 상태 조회

**주요 함수:**
- `submitToControlCenter()`: 관제센터에 신고 제출
- `getControlCenterReportStatus()`: 관제센터 신고 상태 조회

### 3.4 Event Subscriber

**위치:** `src/lib/events/subscriber.ts`

**기능:**
- Redis Pub/Sub 이벤트 구독
- 자동 긴급 신고 생성
- 이벤트 발행

**주요 함수:**
- `startEmergencyWorker()`: 이벤트 구독자 시작
- `handleGeofenceExit()`: Geo-fence 이탈 이벤트 처리
- `handleAIPrediction()`: AI 예측 이벤트 처리

---

## 4. 데이터 흐름

### 4.1 자동 긴급 신고 흐름 (Geo-fence 이탈)

```
1. Geo-fencing Service에서 이탈 감지
   ↓
2. "geofence.exit" 이벤트 발행 (Redis)
   ↓
3. Emergency Service가 이벤트 구독
   ↓
4. 자동 신고 설정 확인
   ├─ AUTO_REPORT_ENABLED 확인
   └─ 환자 설정 확인
   ↓
5. 긴급 신고 생성 (Supabase)
   ├─ status: "pending"
   └─ triggerType: "geofence_exit"
   ↓
6. 관제센터에 신고 제출 (REST API)
   ├─ 성공 시: status → "submitted"
   └─ 실패 시: status → "pending" (재시도 가능)
   ↓
7. "emergency.triggered" 이벤트 발행 (Redis)
   ↓
8. 메인 플랫폼 및 다른 서비스에서 처리
```

### 4.2 자동 긴급 신고 흐름 (AI 위험 점수)

```
1. AI Service에서 위험 점수 계산
   ↓
2. 위험 점수가 임계값 이상인 경우
   ├─ AUTO_REPORT_RISK_THRESHOLD 확인 (기본값: 0.8)
   └─ "ai.prediction" 이벤트 발행 (Redis)
   ↓
3. Emergency Service가 이벤트 구독
   ↓
4. 자동 신고 설정 확인
   ├─ AUTO_REPORT_ENABLED 확인
   └─ 환자 설정 확인
   ↓
5. 긴급 신고 생성 (Supabase)
   ├─ status: "pending"
   ├─ triggerType: "ai_high_risk"
   └─ riskScore: AI 위험 점수
   ↓
6. 관제센터에 신고 제출 (REST API)
   ↓
7. "emergency.triggered" 이벤트 발행 (Redis)
```

### 4.3 수동 긴급 신고 흐름

```
1. 사용자가 POST /api/v1/reports 요청
   ↓
2. 요청 데이터 검증 (Zod)
   ↓
3. 긴급 신고 생성 (Supabase)
   ├─ status: "pending"
   └─ triggerType: "manual"
   ↓
4. 관제센터에 즉시 제출 (REST API)
   ├─ 성공 시: status → "submitted"
   └─ 실패 시: status → "pending"
   ↓
5. 응답 반환
```

### 4.4 신고 상태 업데이트 흐름

```
1. 사용자가 PUT /api/v1/reports/:id/status 요청
   ↓
2. 요청 데이터 검증
   ↓
3. 신고 상태 업데이트 (Supabase)
   ├─ status 변경
   ├─ submitted_at (status가 "submitted"인 경우)
   ├─ completed_at (status가 "completed"인 경우)
   └─ cancelled_at (status가 "cancelled"인 경우)
   ↓
4. 응답 반환
```

---

## 5. 이벤트 통신

### 5.1 구독 이벤트

#### `geofence.exit`

Geo-fence 이탈 이벤트를 구독하여 자동으로 긴급 신고를 생성합니다.

**이벤트 형식:**
```typescript
{
  type: "geofence.exit",
  payload: {
    patientId: string;
    geoFenceId: string;
    location: {
      latitude: number;
      longitude: number;
      timestamp: string;
    };
    distance: number;
  },
  timestamp: string;
  source: string;
}
```

**처리 로직:**
1. 자동 신고 설정 확인 (`AUTO_REPORT_ENABLED`)
2. 긴급 신고 생성
3. 관제센터에 제출
4. `emergency.triggered` 이벤트 발행

#### `ai.prediction`

AI 예측 이벤트를 구독하여 위험 점수가 임계값 이상인 경우 자동으로 긴급 신고를 생성합니다.

**이벤트 형식:**
```typescript
{
  type: "ai.prediction",
  payload: {
    patientId: string;
    riskScore: number;
    isAnomaly: boolean;
    predictionId: string;
  },
  timestamp: string;
  source: string;
}
```

**처리 로직:**
1. 위험 점수 확인 (`riskScore >= AUTO_REPORT_RISK_THRESHOLD`)
2. 자동 신고 설정 확인
3. 긴급 신고 생성
4. 관제센터에 제출
5. `emergency.triggered` 이벤트 발행

### 5.2 발행 이벤트

#### `emergency.triggered`

긴급 신고가 생성되었을 때 발행됩니다.

**이벤트 형식:**
```typescript
{
  type: "emergency.triggered",
  payload: {
    patientId: string;
    reportId: string;
    triggerType: "manual" | "geofence_exit" | "ai_high_risk";
    location: {
      latitude: number;
      longitude: number;
    };
    riskScore?: number;
  },
  timestamp: string;
  source: "carelink-emergency-service";
}
```

---

## 6. 관제센터 연동

### 6.1 API 엔드포인트

**신고 제출:**
- `POST {CONTROL_CENTER_API_URL}/reports`
- 헤더: `Authorization: Bearer {CONTROL_CENTER_API_KEY}`
- 본문: 신고 정보 (JSON)

**신고 상태 조회:**
- `GET {CONTROL_CENTER_API_URL}/reports/{controlCenterReportId}`
- 헤더: `Authorization: Bearer {CONTROL_CENTER_API_KEY}`

### 6.2 에러 처리

- 관제센터 API 호출 실패 시 신고는 `pending` 상태로 유지
- 재시도는 수동으로 상태 업데이트 API를 통해 가능
- 에러 로그 기록

---

## 7. 성능 및 확장성

### 7.1 성능 목표

- **API 응답 시간**: 평균 ≤ 500ms
- **이벤트 처리 시간**: 평균 ≤ 1초
- **관제센터 API 호출**: 타임아웃 5초

### 7.2 확장성 고려사항

- **이벤트 처리**: 비동기 처리로 블로킹 방지
- **데이터베이스**: 인덱스 최적화 (patient_id, status, created_at)
- **캐싱**: Redis를 활용한 캐싱 가능 (향후 구현)

---

## 8. 보안 및 개인정보 보호

### 8.1 데이터 보안

- **RLS (Row Level Security)**: Supabase RLS 정책으로 데이터 접근 제어
- **환경 변수**: 민감한 정보는 환경 변수로 관리
- **API 키**: 관제센터 API 키는 환경 변수로 관리

### 8.2 개인정보 보호

- **최소 정보 원칙**: 필요한 최소한의 정보만 저장
- **데이터 암호화**: Supabase의 기본 암호화 활용
- **접근 제어**: 보호자는 자신의 환자에 대한 신고만 조회 가능

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

