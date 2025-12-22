# CareLink Emergency Service - 테스트 데이터셋 가이드

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 데이터셋 개요](#1-테스트-데이터셋-개요)
2. [긴급 신고 테스트 데이터](#2-긴급-신고-테스트-데이터)
3. [이벤트 테스트 데이터](#3-이벤트-테스트-데이터)
4. [테스트 데이터 생성 스크립트](#4-테스트-데이터-생성-스크립트)
5. [데이터 검증](#5-데이터-검증)

---

## 1. 테스트 데이터셋 개요

### 1.1 목적

테스트 데이터셋은 Emergency Service의 기능을 검증하고, 다양한 시나리오에서 시스템이 올바르게 동작하는지 확인하기 위해 사용됩니다.

### 1.2 데이터셋 구성

| 데이터셋 타입 | 설명 | 샘플 수 |
|-------------|------|---------|
| **수동 신고** | 사용자가 직접 생성한 긴급 신고 | 10개 |
| **자동 신고 (Geo-fence)** | Geo-fence 이탈로 인한 자동 신고 | 10개 |
| **자동 신고 (AI)** | AI 위험 점수 기반 자동 신고 | 10개 |
| **엣지 케이스** | 취소, 상태 변경, 관제센터 연동 실패 등 | 10개 |

---

## 2. 긴급 신고 테스트 데이터

### 2.1 수동 신고 데이터

#### 2.1.1 기본 수동 신고

**특징:**
- 사용자가 직접 생성한 긴급 신고
- 위치: 서울시청 근처
- 트리거 타입: `manual`

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "triggerType": "manual",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "accuracy": 10.0
  },
  "description": "환자가 길을 잃었습니다"
}
```

**예상 결과:**
- `status`: `pending` → `submitted`
- `controlCenterReportId`: 관제센터 리포트 ID
- `submittedAt`: 제출 시간 기록

#### 2.1.2 위험 점수 포함 수동 신고

**특징:**
- AI 위험 점수 정보 포함
- 높은 위험 점수 (0.9)

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "triggerType": "manual",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "accuracy": 10.0
  },
  "riskScore": 0.9,
  "description": "위험 점수가 높아 긴급 신고합니다"
}
```

---

### 2.2 자동 신고 데이터 (Geo-fence 이탈)

#### 2.2.1 기본 Geo-fence 이탈 신고

**특징:**
- Geo-fence 이탈 이벤트로 인한 자동 신고
- 트리거 타입: `geofence_exit`
- 이탈 거리: 150m

**샘플 데이터 (이벤트):**
```json
{
  "type": "geofence.exit",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "geoFenceId": "geo-001",
    "location": {
      "latitude": 37.5675,
      "longitude": 126.9780,
      "timestamp": "2025-11-14T10:00:00Z"
    },
    "distance": 150
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-geofencing-service"
}
```

**예상 결과:**
- 자동으로 긴급 신고 생성
- `status`: `pending` → `submitted`
- `triggerType`: `geofence_exit`
- `emergency.triggered` 이벤트 발행

#### 2.2.2 경계 근처 이탈 신고

**특징:**
- Geo-fence 경계 근처에서 이탈
- 이탈 거리: 110m

**샘플 데이터:**
```json
{
  "type": "geofence.exit",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "geoFenceId": "geo-001",
    "location": {
      "latitude": 37.5673,
      "longitude": 126.9780,
      "timestamp": "2025-11-14T10:00:00Z"
    },
    "distance": 110
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-geofencing-service"
}
```

---

### 2.3 자동 신고 데이터 (AI 위험 점수)

#### 2.3.1 높은 위험 점수 신고

**특징:**
- AI 위험 점수가 임계값(0.8) 이상
- 트리거 타입: `ai_high_risk`
- 위험 점수: 0.9

**샘플 데이터 (이벤트):**
```json
{
  "type": "ai.prediction",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "riskScore": 0.9,
    "isAnomaly": true,
    "predictionId": "pred-001"
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-ai-service"
}
```

**예상 결과:**
- 자동으로 긴급 신고 생성
- `status`: `pending` → `submitted`
- `triggerType`: `ai_high_risk`
- `riskScore`: 0.9
- `emergency.triggered` 이벤트 발행

#### 2.3.2 임계값 근처 위험 점수

**특징:**
- 위험 점수가 임계값(0.8)과 근접
- 위험 점수: 0.81

**샘플 데이터:**
```json
{
  "type": "ai.prediction",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "riskScore": 0.81,
    "isAnomaly": true,
    "predictionId": "pred-002"
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-ai-service"
}
```

---

## 3. 이벤트 테스트 데이터

### 3.1 Geo-fence 이탈 이벤트

#### 3.1.1 기본 이탈 이벤트

```json
{
  "type": "geofence.exit",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "geoFenceId": "geo-001",
    "location": {
      "latitude": 37.5675,
      "longitude": 126.9780,
      "timestamp": "2025-11-14T10:00:00Z"
    },
    "distance": 150
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-geofencing-service"
}
```

### 3.2 AI 예측 이벤트

#### 3.2.1 높은 위험 점수 이벤트

```json
{
  "type": "ai.prediction",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "riskScore": 0.9,
    "isAnomaly": true,
    "predictionId": "pred-001"
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-ai-service"
}
```

#### 3.2.2 낮은 위험 점수 이벤트 (신고 생성 안 됨)

```json
{
  "type": "ai.prediction",
  "payload": {
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "riskScore": 0.5,
    "isAnomaly": false,
    "predictionId": "pred-002"
  },
  "timestamp": "2025-11-14T10:00:00Z",
  "source": "carelink-ai-service"
}
```

---

## 4. 테스트 데이터 생성 스크립트

### 4.1 TypeScript 스크립트

**파일:** `scripts/generate_test_data.ts`

```typescript
import { writeFileSync } from 'fs';
import { join } from 'path';

interface EmergencyReport {
  patientId: string;
  userId: string;
  triggerType: 'manual' | 'geofence_exit' | 'ai_high_risk';
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  riskScore?: number;
  description?: string;
}

function generateManualReport(
  patientId: string,
  userId: string,
  location: [number, number],
  description?: string
): EmergencyReport {
  return {
    patientId,
    userId,
    triggerType: 'manual',
    location: {
      latitude: location[1],
      longitude: location[0],
      accuracy: 10.0,
    },
    description: description || '수동 긴급 신고',
  };
}

function generateGeofenceExitEvent(
  patientId: string,
  geoFenceId: string,
  location: [number, number],
  distance: number
) {
  return {
    type: 'geofence.exit',
    payload: {
      patientId,
      geoFenceId,
      location: {
        latitude: location[1],
        longitude: location[0],
        timestamp: new Date().toISOString(),
      },
      distance,
    },
    timestamp: new Date().toISOString(),
    source: 'carelink-geofencing-service',
  };
}

function generateAIPredictionEvent(
  patientId: string,
  riskScore: number,
  isAnomaly: boolean
) {
  return {
    type: 'ai.prediction',
    payload: {
      patientId,
      riskScore,
      isAnomaly,
      predictionId: `pred-${Date.now()}`,
    },
    timestamp: new Date().toISOString(),
    source: 'carelink-ai-service',
  };
}

// 테스트 데이터 생성
const testData = {
  manualReports: [
    generateManualReport(
      '550e8400-e29b-41d4-a716-446655440000',
      '660e8400-e29b-41d4-a716-446655440001',
      [126.978, 37.5665],
      '환자가 길을 잃었습니다'
    ),
  ],
  geofenceExitEvents: [
    generateGeofenceExitEvent(
      '550e8400-e29b-41d4-a716-446655440000',
      'geo-001',
      [126.978, 37.5675],
      150
    ),
  ],
  aiPredictionEvents: [
    generateAIPredictionEvent(
      '550e8400-e29b-41d4-a716-446655440000',
      0.9,
      true
    ),
  ],
};

// 파일로 저장
const outputPath = join(__dirname, '../tests/data/test_data.json');
writeFileSync(outputPath, JSON.stringify(testData, null, 2));
console.log(`Test data generated: ${outputPath}`);
```

### 4.2 실행 방법

```bash
# TypeScript 컴파일 및 실행
npx tsx scripts/generate_test_data.ts

# 또는 빌드 후 실행
npm run build
node dist/scripts/generate_test_data.js
```

---

## 5. 데이터 검증

### 5.1 긴급 신고 데이터 검증

```typescript
import { z } from 'zod';

const EmergencyReportSchema = z.object({
  patientId: z.string().uuid(),
  userId: z.string().uuid(),
  triggerType: z.enum(['manual', 'geofence_exit', 'ai_high_risk']),
  location: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    accuracy: z.number().min(0).optional(),
  }),
  riskScore: z.number().min(0).max(1).optional(),
  description: z.string().max(1000).optional(),
});

function validateEmergencyReport(data: unknown): boolean {
  try {
    EmergencyReportSchema.parse(data);
    return true;
  } catch (error) {
    console.error('Validation error:', error);
    return false;
  }
}
```

### 5.2 이벤트 데이터 검증

```typescript
const GeofenceExitEventSchema = z.object({
  type: z.literal('geofence.exit'),
  payload: z.object({
    patientId: z.string().uuid(),
    geoFenceId: z.string(),
    location: z.object({
      latitude: z.number(),
      longitude: z.number(),
      timestamp: z.string(),
    }),
    distance: z.number().min(0),
  }),
  timestamp: z.string(),
  source: z.string(),
});

const AIPredictionEventSchema = z.object({
  type: z.literal('ai.prediction'),
  payload: z.object({
    patientId: z.string().uuid(),
    riskScore: z.number().min(0).max(1),
    isAnomaly: z.boolean(),
    predictionId: z.string(),
  }),
  timestamp: z.string(),
  source: z.string(),
});
```

---

## 부록

### A. 샘플 데이터 파일

테스트 데이터는 `tests/data/` 디렉토리에 저장됩니다:

- `manual_reports.json`: 수동 신고 샘플
- `geofence_exit_events.json`: Geo-fence 이탈 이벤트 샘플
- `ai_prediction_events.json`: AI 예측 이벤트 샘플
- `edge_cases.json`: 엣지 케이스 데이터

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

