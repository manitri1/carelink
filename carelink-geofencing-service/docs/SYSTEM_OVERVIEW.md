# CareLink Geo-fencing Service - 시스템 개요 및 상세 설명

**프로젝트명:** CareLink Geo-fencing Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [아키텍처](#2-아키텍처)
3. [핵심 컴포넌트](#3-핵심-컴포넌트)
4. [데이터 흐름](#4-데이터-흐름)
5. [Geo-fencing 엔진 상세](#5-geo-fencing-엔진-상세)
6. [성능 및 확장성](#6-성능-및-확장성)
7. [보안 및 개인정보 보호](#7-보안-및-개인정보-보호)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink Geo-fencing Service는 치매 환자의 안전 구역(Geo-fence)을 설정하고, 환자가 설정된 경계를 벗어날 때 즉시 보호자에게 경보를 전송하는 실시간 경보 시스템입니다.

### 1.2 핵심 기능

1. **Geo-fence 설정 및 관리**
   - Circle 타입: 중심점과 반경으로 정의
   - Polygon 타입: 다각형 영역으로 정의
   - 버퍼 거리 설정 (위치 정확도 보정)

2. **실시간 이탈 감지**
   - 위치 데이터 수신 시 즉시 경계 이탈 확인
   - 목표 응답 시간: ≤ 2초

3. **경보 알림 전송**
   - 이탈 감지 시 다중 채널 알림 (푸시, 이메일, SMS)
   - 경보 로그 자동 저장

4. **이벤트 기반 통신**
   - Redis Pub/Sub을 통한 비동기 이벤트 처리
   - 위치 데이터 수신 이벤트 구독
   - Geo-fence 이탈 이벤트 발행

### 1.3 기술 스택

| 카테고리 | 기술 |
|---------|------|
| **프레임워크** | Next.js 14+ (App Router) |
| **언어** | TypeScript |
| **지리 계산** | Turf.js |
| **이벤트 버스** | Redis Pub/Sub |
| **데이터베이스** | PostgreSQL + PostGIS (Supabase) |
| **검증** | Zod |
| **테스트** | Jest, React Testing Library |

---

## 2. 아키텍처

### 2.1 전체 아키텍처

```
┌─────────────────────────────────────────┐
│      CareLink 메인 플랫폼                │
│      (Next.js - 포트 3000)               │
│                                         │
│  [위치 데이터 수신]                      │
│      ↓                                  │
│  [Supabase 저장]                        │
│      ↓                                  │
│  [이벤트 발행]                           │
│      location.received                  │
└──────────────┬──────────────────────────┘
               │
               │ Redis Pub/Sub
               │
┌──────────────▼──────────────────────────┐
│  CareLink Geo-fencing Service           │
│  (Next.js - 포트 3001)                  │
│                                         │
│  [이벤트 구독]                           │
│      location.received                  │
│      ↓                                  │
│  [Geo-fence 조회]                       │
│      (Supabase)                        │
│      ↓                                  │
│  [이탈 확인]                            │
│      (Turf.js)                          │
│      ├─ Circle 체크                    │
│      └─ Polygon 체크                   │
│      ↓                                  │
│  [경보 저장]                            │
│      (Supabase)                        │
│      ↓                                  │
│  [이벤트 발행]                           │
│      geofence.exit                     │
└──────────────┬──────────────────────────┘
               │
               │ Redis Pub/Sub
               │
┌──────────────▼──────────────────────────┐
│      알림 서비스                         │
│      (푸시/이메일/SMS)                   │
└─────────────────────────────────────────┘
```

### 2.2 마이크로서비스 통신

```
┌─────────────┐         ┌─────────────┐
│  메인 플랫폼 │────────▶│   Redis     │
└─────────────┘         └─────────────┘
                              │
                              │ Pub/Sub
                              │
                    ┌─────────┴─────────┐
                    │                   │
            ┌───────▼──────┐   ┌───────▼──────┐
            │ AI Service   │   │ Geo-fencing  │
            │ (포트 8000)  │   │ (포트 3001)  │
            └──────────────┘   └──────────────┘
```

---

## 3. 핵심 컴포넌트

### 3.1 Geo-fencing Engine

**위치:** `src/lib/geofencing/engine.ts`

**기능:**
- Circle 타입 Geo-fence 이탈 확인
- Polygon 타입 Geo-fence 이탈 확인
- 버퍼 거리 및 위치 정확도 고려
- 여러 Geo-fence 동시 체크

**주요 함수:**
- `checkGeofenceExit()`: 단일 Geo-fence 이탈 확인
- `findExitedGeofences()`: 여러 Geo-fence 중 이탈한 것 찾기

### 3.2 Database Layer

**위치:** `src/lib/geofencing/db.ts`

**기능:**
- Geo-fence CRUD 작업
- 경보 로그 저장 및 조회
- Supabase 클라이언트 관리

**주요 함수:**
- `findActiveGeofencesByPatientId()`: 환자의 활성 Geo-fence 조회
- `createGeofence()`: Geo-fence 생성
- `saveGeofenceAlert()`: 경보 로그 저장

### 3.3 Event Subscriber

**위치:** `src/lib/events/subscriber.ts`

**기능:**
- Redis Pub/Sub 이벤트 구독
- 위치 데이터 수신 이벤트 처리
- Geo-fence 이탈 이벤트 발행

**주요 함수:**
- `startGeofencingWorker()`: 이벤트 구독자 시작
- `handleLocationReceived()`: 위치 데이터 수신 처리
- `handleGeofenceExit()`: Geo-fence 이탈 처리

### 3.4 API Routes

**위치:** `src/app/api/v1/`

**엔드포인트:**
- `/geofences`: Geo-fence CRUD
- `/check`: 위치 이탈 체크
- `/alerts`: 경보 로그 조회
- `/health`: 헬스 체크

---

## 4. 데이터 흐름

### 4.1 위치 데이터 수신 및 이탈 감지

```
1. 메인 플랫폼에서 위치 데이터 수신
   ↓
2. Supabase에 위치 데이터 저장
   ↓
3. Redis에 "location.received" 이벤트 발행
   ↓
4. Geo-fencing Service가 이벤트 구독
   ↓
5. 환자의 활성 Geo-fence 조회 (Supabase)
   ↓
6. 각 Geo-fence에 대해 이탈 확인 (Turf.js)
   ↓
7. 이탈한 Geo-fence가 있으면:
   ├─ 경보 로그 저장 (Supabase)
   ├─ "geofence.exit" 이벤트 발행 (Redis)
   └─ 알림 서비스에 전달
```

### 4.2 Geo-fence 관리

```
1. 사용자가 Geo-fence 생성 요청
   ↓
2. API에서 유효성 검증 (Zod)
   ↓
3. GeoJSON 형식 검증
   ↓
4. Supabase에 저장
   ↓
5. 응답 반환
```

### 4.3 수동 이탈 체크

```
1. 클라이언트가 POST /api/v1/check 요청
   ↓
2. 환자의 활성 Geo-fence 조회
   ↓
3. 위치 데이터로 이탈 확인
   ↓
4. 결과 반환
```

---

## 5. Geo-fencing 엔진 상세

### 5.1 Circle 타입 이탈 확인

**알고리즘:**
1. 중심점과 현재 위치 간 거리 계산 (Haversine 공식)
2. 허용 거리 = 반경 + 버퍼 거리 + 위치 정확도
3. 거리 > 허용 거리이면 이탈

**코드 예시:**
```typescript
const distance = turf.distance(
  turf.point([longitude, latitude]),
  turf.point(center),
  { units: "meters" }
);

const allowedDistance = radius + bufferDistance + accuracy;
const exited = distance > allowedDistance;
```

### 5.2 Polygon 타입 이탈 확인

**알고리즘:**
1. Point-in-Polygon 체크 (Turf.js)
2. 내부에 있으면: 이탈하지 않음
3. 외부에 있으면:
   - 경계로부터의 최소 거리 계산
   - 허용 거리 = 버퍼 거리 + 위치 정확도
   - 거리 > 허용 거리이면 이탈

**코드 예시:**
```typescript
const isInside = turf.booleanPointInPolygon(point, polygon);

if (!isInside) {
  const distanceToBoundary = calculateDistanceToPolygonBoundary(polygon, point);
  const allowedDistance = bufferDistance + accuracy;
  const exited = distanceToBoundary > allowedDistance;
}
```

### 5.3 버퍼 거리

**목적:**
- GPS 위치 정확도 오차 보정
- 경계 근처에서 발생할 수 있는 오탐지 방지

**기본값:** 10미터 (환경 변수로 설정 가능)

**고려 사항:**
- 위치 정확도(accuracy)와 함께 사용
- 버퍼 거리가 너무 크면 오탐지 가능
- 버퍼 거리가 너무 작으면 미탐지 가능

---

## 6. 성능 및 확장성

### 6.1 성능 목표

| 항목 | 목표 | 현재 |
|------|------|------|
| **응답 시간** | ≤ 2초 | - |
| **동시 처리** | 100 req/s | - |
| **이벤트 처리 지연** | ≤ 1초 | - |

### 6.2 최적화 전략

1. **데이터베이스 인덱싱**
   - `patientId` + `isActive` 복합 인덱스
   - `geoFenceId` 인덱스

2. **캐싱**
   - 활성 Geo-fence 캐싱 (Redis)
   - TTL: 5분

3. **비동기 처리**
   - 이벤트 기반 비동기 처리
   - 경보 저장 및 알림 전송 비동기화

### 6.3 확장성

1. **수평 확장**
   - 여러 인스턴스 실행 가능
   - Redis Pub/Sub을 통한 로드 분산

2. **수직 확장**
   - 더 많은 메모리 할당
   - 더 빠른 CPU 사용

---

## 7. 보안 및 개인정보 보호

### 7.1 데이터 보안

1. **인증 및 권한**
   - JWT 토큰 기반 인증
   - 사용자별 Geo-fence 접근 제어

2. **데이터 암호화**
   - HTTPS 통신
   - 데이터베이스 암호화

### 7.2 개인정보 보호

1. **위치 데이터 보호**
   - 최소한의 위치 데이터만 저장
   - 경보 로그 보관 기간 제한

2. **접근 제어**
   - 보호자만 환자의 Geo-fence 조회 가능
   - 관리자 권한 분리

---

## 부록

### A. GeoJSON 형식

**Circle 타입:**
```json
{
  "type": "Point",
  "coordinates": [126.978, 37.5665]
}
```

**Polygon 타입:**
```json
{
  "type": "Polygon",
  "coordinates": [[
    [126.978, 37.5665],
    [126.979, 37.5665],
    [126.979, 37.5675],
    [126.978, 37.5675],
    [126.978, 37.5665]
  ]]
}
```

### B. 이벤트 형식

**location.received:**
```json
{
  "type": "location.received",
  "payload": {
    "locationLog": {
      "patientId": "uuid",
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0,
      "timestamp": "2025-11-15T10:30:00Z"
    }
  },
  "timestamp": "2025-11-15T10:30:00Z",
  "source": "carelink-main-platform"
}
```

**geofence.exit:**
```json
{
  "type": "geofence.exit",
  "payload": {
    "patientId": "uuid",
    "geoFenceId": "uuid",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:30:00Z"
    },
    "distance": 115.5
  },
  "timestamp": "2025-11-15T10:30:00Z",
  "source": "carelink-geofencing-service"
}
```

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

