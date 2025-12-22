# CareLink Geo-fencing Service - API 명세서 및 데이터 형식

**프로젝트명:** CareLink Geo-fencing Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [API 엔드포인트](#2-api-엔드포인트)
3. [입출력 데이터 형식](#3-입출력-데이터-형식)
4. [Geo-fence 타입](#4-geo-fence-타입)
5. [이벤트 통신](#5-이벤트-통신)
6. [에러 처리](#6-에러-처리)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink Geo-fencing Service는 치매 환자의 안전 구역(Geo-fence)을 설정하고, 환자가 설정된 경계를 벗어날 때 즉시 보호자에게 경보를 전송하는 실시간 경보 시스템입니다.

### 1.2 주요 기능

- **Geo-fence 설정 및 관리**: Circle/Polygon 타입 안전 구역 설정
- **실시간 이탈 감지**: 위치 데이터 수신 시 즉시 경계 이탈 확인 (≤ 2초)
- **경보 알림 전송**: 이탈 감지 시 다중 채널 알림 (푸시, 이메일, SMS)
- **경보 로그 관리**: 모든 경보 이벤트 기록 및 조회
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 이벤트 구독 및 발행

### 1.3 기술 스택

- **프레임워크**: Next.js 14+ (App Router)
- **언어**: TypeScript
- **지리 계산**: Turf.js
- **데이터베이스**: PostgreSQL + PostGIS (Supabase)
- **이벤트 버스**: Redis Pub/Sub

---

## 2. API 엔드포인트

### 2.1 Geo-fence 관리 API

#### GET `/api/v1/geofences`

Geo-fence 목록을 조회합니다.

**쿼리 파라미터:**
- `patientId` (필수): 환자 UUID

**응답 형식:**
```json
{
  "success": true,
  "geoFences": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "patientId": "660e8400-e29b-41d4-a716-446655440001",
      "userId": "770e8400-e29b-41d4-a716-446655440002",
      "name": "집",
      "type": "circle",
      "geometry": {
        "type": "Point",
        "coordinates": [126.978, 37.5665]
      },
      "isActive": true,
      "bufferDistance": 10,
      "createdAt": "2025-11-15T10:00:00Z",
      "updatedAt": "2025-11-15T10:00:00Z"
    }
  ]
}
```

**에러 응답:**
```json
{
  "error": "patientId is required"
}
```
- 상태 코드: 400

---

#### POST `/api/v1/geofences`

새로운 Geo-fence를 생성합니다.

**요청 헤더:**
```
Content-Type: application/json
```

**요청 본문:**
```json
{
  "patientId": "string (필수, UUID)",
  "userId": "string (필수, UUID)",
  "name": "string (필수, 1-100자)",
  "type": "circle | polygon (필수)",
  "geometry": "GeoJSON.Geometry (필수)",
  "isActive": "boolean (기본값: true)",
  "bufferDistance": "number (선택, 0-1000 미터, 기본값: 10)"
}
```

**요청 예시 (Circle):**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "집",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.978, 37.5665]
  },
  "isActive": true,
  "bufferDistance": 10
}
```

**요청 예시 (Polygon):**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "공원",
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
  },
  "isActive": true,
  "bufferDistance": 15
}
```

**응답 형식:**
```json
{
  "success": true,
  "geoFence": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "660e8400-e29b-41d4-a716-446655440001",
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "name": "집",
    "type": "circle",
    "geometry": {
      "type": "Point",
      "coordinates": [126.978, 37.5665]
    },
    "isActive": true,
    "bufferDistance": 10,
    "createdAt": "2025-11-15T10:00:00Z",
    "updatedAt": "2025-11-15T10:00:00Z"
  }
}
```
- 상태 코드: 201

**에러 응답:**
```json
{
  "error": "Invalid request data",
  "details": [
    {
      "path": ["patientId"],
      "message": "Invalid uuid"
    }
  ]
}
```
- 상태 코드: 400

---

#### GET `/api/v1/geofences/:id`

특정 Geo-fence를 조회합니다.

**경로 파라미터:**
- `id` (필수): Geo-fence UUID

**응답 형식:**
```json
{
  "success": true,
  "geoFence": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "660e8400-e29b-41d4-a716-446655440001",
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "name": "집",
    "type": "circle",
    "geometry": {
      "type": "Point",
      "coordinates": [126.978, 37.5665]
    },
    "isActive": true,
    "bufferDistance": 10,
    "createdAt": "2025-11-15T10:00:00Z",
    "updatedAt": "2025-11-15T10:00:00Z"
  }
}
```

**에러 응답:**
```json
{
  "error": "Geo-fence not found"
}
```
- 상태 코드: 404

---

#### PUT `/api/v1/geofences/:id`

Geo-fence를 수정합니다.

**경로 파라미터:**
- `id` (필수): Geo-fence UUID

**요청 본문:**
```json
{
  "name": "string (선택, 1-100자)",
  "type": "circle | polygon (선택)",
  "geometry": "GeoJSON.Geometry (선택)",
  "isActive": "boolean (선택)",
  "bufferDistance": "number (선택, 0-1000 미터)"
}
```

**요청 예시:**
```json
{
  "name": "집 (수정됨)",
  "isActive": false,
  "bufferDistance": 15
}
```

**응답 형식:**
```json
{
  "success": true,
  "geoFence": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "660e8400-e29b-41d4-a716-446655440001",
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "name": "집 (수정됨)",
    "type": "circle",
    "geometry": {
      "type": "Point",
      "coordinates": [126.978, 37.5665]
    },
    "isActive": false,
    "bufferDistance": 15,
    "createdAt": "2025-11-15T10:00:00Z",
    "updatedAt": "2025-11-15T10:30:00Z"
  }
}
```

---

#### DELETE `/api/v1/geofences/:id`

Geo-fence를 삭제합니다.

**경로 파라미터:**
- `id` (필수): Geo-fence UUID

**응답 형식:**
```json
{
  "success": true,
  "message": "Geo-fence deleted successfully"
}
```

**에러 응답:**
```json
{
  "error": "Geo-fence not found"
}
```
- 상태 코드: 404

---

### 2.2 위치 이탈 체크 API

#### POST `/api/v1/check`

위치 데이터를 기반으로 Geo-fence 이탈을 확인합니다.

**요청 헤더:**
```
Content-Type: application/json
```

**요청 본문:**
```json
{
  "patientId": "string (필수, UUID)",
  "latitude": "number (필수, -90 ~ 90)",
  "longitude": "number (필수, -180 ~ 180)",
  "accuracy": "number (선택, 0 ~ 1000 미터)"
}
```

**요청 예시:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "latitude": 37.5675,
  "longitude": 126.9780,
  "accuracy": 10.0
}
```

**응답 형식:**
```json
{
  "success": true,
  "exited": true,
  "exitedGeofences": [
    {
      "geoFenceId": "660e8400-e29b-41d4-a716-446655440001",
      "name": "집",
      "distance": 115.5
    }
  ]
}
```

**이탈하지 않은 경우:**
```json
{
  "success": true,
  "exited": false,
  "exitedGeofences": []
}
```

**활성 Geo-fence가 없는 경우:**
```json
{
  "success": true,
  "exited": false,
  "message": "No active geofences found"
}
```

**에러 응답:**
```json
{
  "error": "Invalid request data",
  "details": [
    {
      "path": ["patientId"],
      "message": "Invalid uuid"
    }
  ]
}
```
- 상태 코드: 400

---

### 2.3 경보 로그 API

#### GET `/api/v1/alerts`

경보 로그를 조회합니다.

**쿼리 파라미터:**
- `patientId` (선택): 환자 UUID
- `geoFenceId` (선택): Geo-fence UUID
- `limit` (선택): 조회 개수 (기본값: 100, 최대: 1000)

**응답 형식:**
```json
{
  "success": true,
  "alerts": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "patientId": "660e8400-e29b-41d4-a716-446655440001",
      "geoFenceId": "770e8400-e29b-41d4-a716-446655440002",
      "alertType": "exit",
      "latitude": 37.5675,
      "longitude": 126.9780,
      "distance": 115.5,
      "timestamp": "2025-11-15T10:30:00Z",
      "notificationSent": true,
      "notificationChannels": ["push", "email"]
    }
  ]
}
```

---

### 2.4 헬스 체크 API

#### GET `/api/v1/health`

서비스 상태를 확인합니다.

**응답 형식:**
```json
{
  "status": "healthy",
  "timestamp": "2025-11-15T10:30:00Z",
  "service": "carelink-geofencing-service",
  "version": "1.0.0"
}
```

---

## 3. 입출력 데이터 형식

### 3.1 Geo-fence 데이터 모델

```typescript
interface GeoFence {
  id: string;                    // UUID
  patientId: string;             // 환자 UUID
  userId: string;                 // 사용자 UUID
  name: string;                   // Geo-fence 이름 (1-100자)
  type: "circle" | "polygon";     // 타입
  geometry: GeoJSON.Geometry;    // GeoJSON 형식
  isActive: boolean;              // 활성화 여부
  bufferDistance?: number;        // 버퍼 거리 (미터, 0-1000)
  createdAt: Date;               // 생성 일시
  updatedAt: Date;                // 수정 일시
}
```

### 3.2 Circle Geo-fence

```typescript
interface CircleGeoFence extends GeoFence {
  type: "circle";
  geometry: {
    type: "Point";
    coordinates: [number, number];  // [경도, 위도]
  };
  radius: number;  // 반경 (미터)
}
```

### 3.3 Polygon Geo-fence

```typescript
interface PolygonGeoFence extends GeoFence {
  type: "polygon";
  geometry: {
    type: "Polygon";
    coordinates: number[][][];  // [[[경도, 위도], ...]]
  };
}
```

### 3.4 경보 로그 데이터 모델

```typescript
interface GeofenceAlert {
  id: string;                    // UUID
  patientId: string;             // 환자 UUID
  geoFenceId: string;           // Geo-fence UUID
  alertType: "exit" | "enter";  // 경보 타입
  latitude: number;              // 위도
  longitude: number;             // 경도
  distance: number;              // 경계로부터의 거리 (미터)
  timestamp: Date;               // 발생 일시
  notificationSent: boolean;    // 알림 전송 여부
  notificationChannels?: string[];  // 알림 채널 ["push", "email", "sms"]
}
```

---

## 4. Geo-fence 타입

### 4.1 Circle 타입

**특징:**
- 중심점과 반경으로 정의
- 간단하고 빠른 계산
- 대부분의 사용 사례에 적합

**GeoJSON 형식:**
```json
{
  "type": "Point",
  "coordinates": [126.978, 37.5665]
}
```

**추가 정보:**
- `radius`: 반경 (미터)
- 중심점은 `geometry.coordinates`에 저장

### 4.2 Polygon 타입

**특징:**
- 다각형 영역으로 정의
- 복잡한 형태의 영역 표현 가능
- 계산 비용이 Circle보다 높음

**GeoJSON 형식:**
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

**요구사항:**
- 첫 번째 점과 마지막 점이 같아야 함 (닫힌 다각형)
- 최소 4개의 점 필요 (삼각형 + 닫기)

---

## 5. 이벤트 통신

### 5.1 구독 이벤트

#### location.received

위치 데이터가 수신되었을 때 발행되는 이벤트입니다.

**이벤트 형식:**
```json
{
  "type": "location.received",
  "payload": {
    "locationLog": {
      "patientId": "550e8400-e29b-41d4-a716-446655440000",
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

**처리 과정:**
1. 이벤트 수신
2. 환자의 활성 Geo-fence 조회
3. 이탈 확인
4. 이탈한 경우 경보 처리

---

### 5.2 발행 이벤트

#### geofence.exit

Geo-fence 이탈이 감지되었을 때 발행되는 이벤트입니다.

**이벤트 형식:**
```json
{
  "type": "geofence.exit",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "geoFenceId": "660e8400-e29b-41d4-a716-446655440001",
    "location": {
      "latitude": 37.5675,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:30:00Z"
    },
    "distance": 115.5
  },
  "timestamp": "2025-11-15T10:30:00Z",
  "source": "carelink-geofencing-service"
}
```

**구독자:**
- 알림 서비스 (푸시/이메일/SMS 전송)
- 메인 플랫폼 (UI 업데이트)

---

## 6. 에러 처리

### 6.1 HTTP 상태 코드

| 코드 | 의미 | 사용 사례 |
|------|------|----------|
| 200 | OK | 성공적인 조회/수정/삭제 |
| 201 | Created | Geo-fence 생성 성공 |
| 400 | Bad Request | 잘못된 요청 데이터 |
| 404 | Not Found | 리소스를 찾을 수 없음 |
| 500 | Internal Server Error | 서버 내부 오류 |

### 6.2 에러 응답 형식

**일반 에러:**
```json
{
  "error": "Error message"
}
```

**유효성 검증 에러:**
```json
{
  "error": "Invalid request data",
  "details": [
    {
      "path": ["patientId"],
      "message": "Invalid uuid"
    },
    {
      "path": ["latitude"],
      "message": "Number must be greater than or equal to -90"
    }
  ]
}
```

### 6.3 일반적인 에러

#### 400 Bad Request

**원인:**
- 필수 필드 누락
- 잘못된 데이터 형식
- 유효성 검증 실패

**해결 방법:**
- 요청 본문 확인
- 데이터 형식 확인
- API 명세서 참조

#### 404 Not Found

**원인:**
- 존재하지 않는 Geo-fence ID
- 삭제된 리소스

**해결 방법:**
- 올바른 ID 사용
- 리소스 존재 여부 확인

#### 500 Internal Server Error

**원인:**
- 데이터베이스 연결 오류
- Redis 연결 오류
- 내부 서버 오류

**해결 방법:**
- 서버 로그 확인
- 데이터베이스/Redis 상태 확인
- 관리자에게 문의

---

## 부록

### A. GeoJSON 스펙

Geo-fence는 GeoJSON 형식을 따릅니다:
- [GeoJSON 스펙](https://geojson.org/)

### B. Turf.js 문서

지리 계산은 Turf.js를 사용합니다:
- [Turf.js 문서](https://turfjs.org/)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

