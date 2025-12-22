# CareLink Emergency Service - API 명세서

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [API 엔드포인트](#2-api-엔드포인트)
3. [입출력 데이터 형식](#3-입출력-데이터-형식)
4. [이벤트 통신](#4-이벤트-통신)
5. [에러 처리](#5-에러-처리)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink Emergency Service는 치매 환자의 긴급 상황을 감지하고 관제센터에 신고를 전송하는 실시간 긴급 신고 시스템입니다.

### 1.2 주요 기능

- **긴급 신고 생성 및 관리**: 수동 신고 및 자동 신고 (Geo-fence 이탈, AI 위험 점수)
- **관제센터 API 연동**: REST API를 통한 신고 제출 및 상태 추적
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 이벤트 구독 및 발행
- **신고 상태 관리**: 대기, 제출, 진행 중, 완료, 취소 상태 추적

---

## 2. API 엔드포인트

### 2.1 긴급 신고 관리 API

#### GET `/api/v1/reports`

긴급 신고 목록을 조회합니다.

**쿼리 파라미터:**
- `patientId` (선택): 환자 UUID
- `userId` (선택): 사용자 UUID
- `status` (선택): 신고 상태 (`pending`, `submitted`, `in_progress`, `completed`, `cancelled`)
- `limit` (선택): 조회 개수 (기본값: 100)

**응답 형식:**
```json
{
  "success": true,
  "reports": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "patientId": "660e8400-e29b-41d4-a716-446655440001",
      "userId": "770e8400-e29b-41d4-a716-446655440002",
      "status": "submitted",
      "triggerType": "geofence_exit",
      "location": {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "accuracy": 10.0
      },
      "riskScore": 0.85,
      "description": "Geo-fence 이탈 감지",
      "controlCenterReportId": "cc-report-123",
      "submittedAt": "2025-11-14T10:00:00Z",
      "createdAt": "2025-11-14T10:00:00Z",
      "updatedAt": "2025-11-14T10:00:00Z"
    }
  ]
}
```

#### POST `/api/v1/reports`

긴급 신고를 생성합니다.

**요청 본문:**
```json
{
  "patientId": "660e8400-e29b-41d4-a716-446655440001",
  "userId": "770e8400-e29b-41d4-a716-446655440002",
  "triggerType": "manual",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "accuracy": 10.0
  },
  "riskScore": 0.85,
  "description": "수동 긴급 신고"
}
```

**응답 형식:**
```json
{
  "success": true,
  "report": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "660e8400-e29b-41d4-a716-446655440001",
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "status": "pending",
    "triggerType": "manual",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0
    },
    "riskScore": 0.85,
    "description": "수동 긴급 신고",
    "createdAt": "2025-11-14T10:00:00Z",
    "updatedAt": "2025-11-14T10:00:00Z"
  }
}
```

#### GET `/api/v1/reports/:id`

긴급 신고 상세 정보를 조회합니다.

**응답 형식:**
```json
{
  "success": true,
  "report": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "660e8400-e29b-41d4-a716-446655440001",
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "status": "submitted",
    "triggerType": "geofence_exit",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0
    },
    "riskScore": 0.85,
    "description": "Geo-fence 이탈 감지",
    "controlCenterReportId": "cc-report-123",
    "submittedAt": "2025-11-14T10:00:00Z",
    "createdAt": "2025-11-14T10:00:00Z",
    "updatedAt": "2025-11-14T10:00:00Z"
  }
}
```

#### PUT `/api/v1/reports/:id/status`

긴급 신고 상태를 업데이트합니다.

**요청 본문:**
```json
{
  "status": "submitted",
  "controlCenterReportId": "cc-report-123"
}
```

**응답 형식:**
```json
{
  "success": true,
  "report": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "submitted",
    "controlCenterReportId": "cc-report-123",
    "submittedAt": "2025-11-14T10:00:00Z",
    "updatedAt": "2025-11-14T10:00:00Z"
  }
}
```

#### POST `/api/v1/reports/:id/cancel`

긴급 신고를 취소합니다.

**응답 형식:**
```json
{
  "success": true,
  "report": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "status": "cancelled",
    "cancelledAt": "2025-11-14T10:00:00Z",
    "updatedAt": "2025-11-14T10:00:00Z"
  }
}
```

### 2.2 기타 API

#### GET `/api/v1/health`

헬스 체크 엔드포인트입니다.

**응답 형식:**
```json
{
  "status": "healthy",
  "service": "CareLink Emergency Service",
  "version": "1.0.0",
  "timestamp": "2025-11-14T10:00:00Z"
}
```

---

## 3. 입출력 데이터 형식

### 3.1 신고 상태 (ReportStatus)

- `pending`: 대기 중
- `submitted`: 제출됨
- `in_progress`: 진행 중
- `completed`: 완료
- `cancelled`: 취소됨

### 3.2 트리거 타입 (TriggerType)

- `manual`: 수동 신고
- `geofence_exit`: Geo-fence 이탈
- `ai_high_risk`: AI 위험 점수 높음

---

## 4. 이벤트 통신

### 4.1 구독 이벤트

#### `geofence.exit`

Geo-fence 이탈 이벤트를 구독하여 자동으로 긴급 신고를 생성합니다.

#### `ai.prediction`

AI 예측 이벤트를 구독하여 위험 점수가 임계값 이상인 경우 자동으로 긴급 신고를 생성합니다.

### 4.2 발행 이벤트

#### `emergency.triggered`

긴급 신고가 생성되었을 때 발행됩니다.

---

## 5. 에러 처리

### 5.1 에러 응답 형식

```json
{
  "error": "에러 메시지",
  "details": [
    {
      "field": "patientId",
      "message": "Invalid UUID format"
    }
  ]
}
```

### 5.2 HTTP 상태 코드

- `200`: 성공
- `201`: 생성 성공
- `400`: 잘못된 요청
- `404`: 리소스를 찾을 수 없음
- `500`: 서버 오류

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

