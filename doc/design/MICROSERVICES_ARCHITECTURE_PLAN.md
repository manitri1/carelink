# 마이크로서비스 아키텍처 분리 및 통합 계획서

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼 (CareLink)  
**작성일:** 2025년 11월  
**버전:** 1.0  
**참조 문서:** 
- [작업 계획서](./task.md)
- [시스템 통합 설계](./SYSTEM_INTEGRATION_DESIGN.md)
- [AI 배회 패턴 분석 시스템](./AI_WANDERING_PATTERN_DESIGN.md)
- [Geo-fencing 경보 시스템](./GEOFENCING_ALERT_DESIGN.md)

---

## 📋 목차

1. [개요](#1-개요)
2. [현재 아키텍처 분석](#2-현재-아키텍처-분석)
3. [마이크로서비스 분리 전략](#3-마이크로서비스-분리-전략)
4. [프로젝트 구조](#4-프로젝트-구조)
5. [통신 및 통합 방안](#5-통신-및-통합-방안)
6. [개발 및 테스트 전략](#6-개발-및-테스트-전략)
7. [배포 전략](#7-배포-전략)
8. [단계별 구현 계획](#8-단계별-구현-계획)

---

## 1. 개요

### 1.1 목적

AI 배회 패턴 분석 시스템(F3), Geo-fencing 경보 시스템(F4), 긴급 신고 및 구조 요청 시스템(F5)을 별도의 독립적인 프로젝트로 분리하여 개발하고, 이벤트 기반 아키텍처를 통해 CareLink 메인 플랫폼과 통합하는 방안을 제시합니다.

### 1.2 핵심 원칙

1. **독립적 개발 및 배포**
   - 각 서비스를 독립적으로 개발, 테스트, 배포 가능
   - 서비스별 기술 스택 선택 자유도

2. **느슨한 결합 (Loose Coupling)**
   - 이벤트 기반 통신으로 서비스 간 직접 의존성 최소화
   - API Gateway를 통한 통합

3. **높은 응집도 (High Cohesion)**
   - 각 서비스는 단일 책임 원칙 준수
   - 명확한 경계와 인터페이스

4. **확장성 및 유지보수성**
   - 서비스별 독립적 확장 가능
   - 장애 격리 및 복구 용이

---

## 2. 현재 아키텍처 분석

### 2.1 현재 구조

```
┌─────────────────────────────────────────┐
│         CareLink 메인 프로젝트            │
│  (Next.js - Monolithic)                 │
│                                         │
│  ┌──────────┐  ┌──────────┐          │
│  │   F1-F2  │  │   F7-F9  │          │
│  │  (완료)   │  │  (완료)  │          │
│  └──────────┘  └──────────┘          │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │  F3, F4, F5 (구현 예정)         │   │
│  │  - 같은 프로젝트 내 구현         │   │
│  │  - 직접 통합                    │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

### 2.2 분리 필요성

#### 장점
- ✅ **독립적 개발:** 각 팀이 병렬 개발 가능
- ✅ **기술 스택 자유도:** F3은 Python/FastAPI, F4/F5는 Node.js/Next.js
- ✅ **독립적 배포:** 서비스별 배포 주기 분리
- ✅ **장애 격리:** 한 서비스 장애가 다른 서비스에 영향 최소화
- ✅ **확장성:** 서비스별 독립적 스케일링

#### 고려사항
- ⚠️ **통신 복잡도:** 서비스 간 통신 오버헤드
- ⚠️ **데이터 일관성:** 분산 트랜잭션 관리
- ⚠️ **운영 복잡도:** 다중 서비스 모니터링 및 관리

---

## 3. 마이크로서비스 분리 전략

### 3.1 서비스 분리 계획

```
┌─────────────────────────────────────────────────────────────┐
│                    CareLink 메인 플랫폼                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                │
│  │   F1-F2  │  │   F7-F9  │  │  API GW   │                │
│  │  (완료)   │  │  (완료)  │  │           │                │
│  └──────────┘  └──────────┘  └─────┬─────┘                │
└─────────────────────────────────────┼────────────────────────┘
                                      │
        ┌─────────────────────────────┼─────────────────────────────┐
        │                             │                             │
        ▼                             ▼                             ▼
┌──────────────┐            ┌──────────────┐            ┌──────────────┐
│  AI 서비스    │            │ Geo-fencing  │            │  긴급 신고    │
│  (F3)        │            │  서비스 (F4) │            │  서비스 (F5)  │
│              │            │              │            │              │
│  FastAPI     │            │  Next.js     │            │  Next.js     │
│  Python      │            │  TypeScript  │            │  TypeScript  │
│  PyTorch     │            │  Turf.js     │            │  REST API    │
└──────────────┘            └──────────────┘            └──────────────┘
```

### 3.2 서비스별 상세 사양

#### 3.2.1 AI 배회 패턴 분석 서비스 (F3)

**프로젝트명:** `carelink-ai-service`

**기술 스택:**
- **프레임워크:** FastAPI (Python 3.10+)
- **AI/ML:** PyTorch, scikit-learn
- **데이터 처리:** pandas, numpy
- **데이터베이스:** PostgreSQL (Supabase) - 읽기 전용
- **캐싱:** Redis (선택사항)

**주요 기능:**
- 위치 데이터 기반 위험 점수 계산
- LSTM/GRU 모델 서빙
- Isolation Forest 이상 탐지
- 모델 버전 관리

**API 엔드포인트:**
- `POST /api/v1/predict` - 위험 점수 예측
- `GET /api/v1/models` - 모델 정보 조회
- `GET /api/v1/models/{model_id}` - 모델 상세 조회
- `DELETE /api/v1/models/{model_id}` - 모델 삭제
- `POST /api/v1/train` - 모델 학습 시작
- `GET /api/v1/train/{job_id}` - 학습 상태 조회
- `GET /api/v1/train/{job_id}/metrics` - 학습 메트릭 조회
- `GET /api/v1/train` - 학습 작업 목록
- `POST /api/v1/train/{job_id}/analyze` - 학습 결과 분석
- `POST /api/v1/train/suggest-config` - 재학습 설정 제안
- `GET /api/v1/datasets` - 데이터셋 목록
- `GET /api/v1/datasets/{dataset_id}` - 데이터셋 상세
- `POST /api/v1/datasets` - 데이터셋 생성
- `DELETE /api/v1/datasets/{dataset_id}` - 데이터셋 삭제
- `GET /api/v1/datasets/{dataset_id}/samples` - 샘플 데이터 조회
- `POST /api/v1/evaluate` - 모델 평가 실행
- `POST /api/v1/evaluate/analyze` - 평가 결과 분석
- `POST /api/v1/evaluate/suggest-config` - 재학습 설정 제안
- `GET /health` - 헬스 체크 (확장된 메트릭 포함)

**독립 실행 (Windows):**
```powershell
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1  # 가상환경 활성화
uvicorn app.main:app --reload --host 0.0.0.0 --port 3002
```

---

#### 3.2.2 Geo-fencing 경보 서비스 (F4)

**프로젝트명:** `carelink-geofencing-service`

**기술 스택:**
- **프레임워크:** Next.js 14+ (App Router)
- **언어:** TypeScript
- **지리 계산:** Turf.js
- **데이터베이스:** PostgreSQL + PostGIS (Supabase)
- **이벤트:** Redis Pub/Sub 또는 In-Memory Event Bus

**주요 기능:**
- Geo-fence 설정 및 관리
- 실시간 이탈 감지
- 경보 알림 전송
- 경보 로그 관리

**API 엔드포인트:**
- `GET /api/v1/geofences` - Geo-fence 목록 조회
- `POST /api/v1/geofences` - Geo-fence 생성
- `PUT /api/v1/geofences/:id` - Geo-fence 수정
- `DELETE /api/v1/geofences/:id` - Geo-fence 삭제
- `POST /api/v1/check` - 위치 이탈 체크
- `GET /api/v1/alerts` - 경보 로그 조회
- `GET /api/v1/health` - 헬스 체크

**독립 실행 (Windows):**
```powershell
cd carelink-geofencing-service
npm install
npm run dev  # 개발 서버 (포트 3001)
npm run build && npm start  # 프로덕션
```

---

#### 3.2.3 긴급 신고 및 구조 요청 서비스 (F5)

**프로젝트명:** `carelink-emergency-service`

**기술 스택:**
- **프레임워크:** Next.js 14+ (App Router)
- **언어:** TypeScript
- **데이터베이스:** PostgreSQL (Supabase)
- **외부 연동:** 관제센터 API (REST/WebSocket)
- **알림:** SMS, 이메일 (선택사항)

**주요 기능:**
- 긴급 신고 생성 및 관리
- 관제센터 API 연동
- 신고 상태 추적
- 신고 내역 관리

**API 엔드포인트:**
- `POST /api/v1/reports` - 긴급 신고 생성
- `GET /api/v1/reports` - 신고 목록 조회
- `GET /api/v1/reports/:id` - 신고 상세 조회
- `PUT /api/v1/reports/:id/status` - 신고 상태 업데이트
- `POST /api/v1/reports/:id/cancel` - 신고 취소
- `GET /api/v1/health` - 헬스 체크

**독립 실행 (Windows):**
```powershell
cd carelink-emergency-service
npm install
npm run dev  # 개발 서버 (포트 3002)
npm run build && npm start  # 프로덕션
```

---

## 4. 프로젝트 구조

### 4.1 전체 프로젝트 구조

```
carelink/
├── carelink-main/              # 메인 플랫폼 (기존)
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   └── location/
│   │   │   │       └── receive/  # 위치 데이터 수신 (F2)
│   │   │   ├── dashboard/        # 대시보드 (F7)
│   │   │   ├── caregiver/       # 보호자 관리 (F8)
│   │   │   └── settings/        # 설정 (F9)
│   │   └── lib/
│   │       └── events/
│   │           └── event-bus.ts  # 이벤트 버스
│   └── package.json
│
├── carelink-ai-service/         # AI 서비스 (F3) - 새 프로젝트
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/
│   │   │       ├── predict.py
│   │   │       └── models.py
│   │   ├── models/
│   │   │   ├── lstm_model.py
│   │   │   └── isolation_forest.py
│   │   └── services/
│   │       ├── prediction.py
│   │       └── preprocessing.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── carelink-geofencing-service/ # Geo-fencing 서비스 (F4) - 새 프로젝트
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   └── v1/
│   │   │   │       ├── geofences/
│   │   │   │       ├── check/
│   │   │   │       └── alerts/
│   │   │   └── (geofence-settings)/  # UI (선택사항)
│   │   └── lib/
│   │       ├── geofencing/
│   │       │   ├── engine.ts
│   │       │   └── worker.ts
│   │       └── events/
│   │           └── subscriber.ts
│   └── package.json
│
├── carelink-emergency-service/  # 긴급 신고 서비스 (F5) - 새 프로젝트
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   └── v1/
│   │   │   │       └── reports/
│   │   │   └── (emergency)/  # UI (선택사항)
│   │   └── lib/
│   │       ├── emergency/
│   │       │   ├── reporter.ts
│   │       │   └── worker.ts
│   │       └── events/
│   │           └── subscriber.ts
│   └── package.json
│
└── shared/                      # 공유 라이브러리 (선택사항)
    ├── types/
    │   └── events.ts            # 이벤트 타입 정의
    └── schemas/
        └── location.ts          # 공통 스키마
```

---

## 5. 통신 및 통합 방안

### 5.1 통신 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    위치 데이터 수신 (F2)                       │
│              POST /api/location/receive                      │
└───────────────────────────┬─────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    이벤트 버스 (Event Bus)                     │
│  ┌────────────────────────────────────────────────────┐     │
│  │  옵션 1: In-Memory EventEmitter (개발)              │     │
│  │  옵션 2: Redis Pub/Sub (프로덕션)                  │     │
│  │  옵션 3: RabbitMQ / AWS SQS (대규모)               │     │
│  └────────────────────────────────────────────────────┘     │
└───────────────────────────┬─────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  AI 서비스    │    │ Geo-fencing  │    │  긴급 신고    │
│  (F3)        │    │  서비스 (F4) │    │  서비스 (F5)  │
│              │    │              │    │              │
│  이벤트 구독   │    │  이벤트 구독   │    │  이벤트 구독   │
│  HTTP API    │    │  HTTP API    │    │  HTTP API    │
└──────┬───────┘    └──────┬───────┘    └──────┬───────┘
       │                   │                   │
       └───────────────────┼───────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    API Gateway (선택사항)                     │
│  - 통합 인증                                                  │
│  - 라우팅                                                    │
│  - 로드 밸런싱                                                │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 이벤트 기반 통신

#### 5.2.1 이벤트 타입 정의

**공유 이벤트 타입 (shared/types/events.ts):**

```typescript
// 위치 데이터 수신 이벤트
export type LocationReceivedEvent = {
  type: 'location.received';
  payload: {
    locationLog: {
      id: string;
      patientId: string;
      deviceId: string;
      latitude: number;
      longitude: number;
      accuracy?: number;
      timestamp: string;
    };
  };
  timestamp: string;
  source: 'carelink-main';
};

// Geo-fence 이탈 이벤트
export type GeofenceExitEvent = {
  type: 'geofence.exit';
  payload: {
    patientId: string;
    geoFenceId: string;
    location: {
      latitude: number;
      longitude: number;
      timestamp: string;
    };
  };
  timestamp: string;
  source: 'carelink-geofencing-service';
};

// AI 예측 이벤트
export type AIPredictionEvent = {
  type: 'ai.prediction';
  payload: {
    patientId: string;
    riskScore: number;
    isAnomaly: boolean;
    predictionId: string;
  };
  timestamp: string;
  source: 'carelink-ai-service';
};

// 긴급 신고 이벤트
export type EmergencyTriggeredEvent = {
  type: 'emergency.triggered';
  payload: {
    patientId: string;
    reportId: string;
    triggerType: 'manual' | 'geofence_exit' | 'ai_high_risk';
    location: {
      latitude: number;
      longitude: number;
    };
  };
  timestamp: string;
  source: 'carelink-emergency-service';
};
```

#### 5.2.2 이벤트 발행 (메인 플랫폼)

```typescript
// carelink-main/src/app/api/location/receive/route.ts

import { eventBus } from '@/lib/events/event-bus';
import type { LocationReceivedEvent } from '@/shared/types/events';

export async function POST(request: NextRequest) {
  try {
    // 1. 데이터 검증 및 저장
    const locationLog = await saveLocationData(normalizedData);

    // 2. 이벤트 발행 (비동기, 블로킹하지 않음)
    await eventBus.publish<LocationReceivedEvent>({
      type: 'location.received',
      payload: {
        locationLog: {
          id: locationLog.id,
          patientId: locationLog.patientId,
          deviceId: locationLog.deviceId,
          latitude: locationLog.latitude,
          longitude: locationLog.longitude,
          accuracy: locationLog.accuracy,
          timestamp: locationLog.timestamp.toISOString(),
        },
      },
      timestamp: new Date().toISOString(),
      source: 'carelink-main',
    });

    return NextResponse.json({ success: true, locationLog }, { status: 201 });
  } catch (error) {
    // 에러 처리
  }
}
```

#### 5.2.3 이벤트 구독 (각 서비스)

**AI 서비스 (F3):**

```python
# carelink-ai-service/app/services/event_subscriber.py

import redis
import json
from typing import Callable
from app.services.prediction import PredictionService

class EventSubscriber:
    def __init__(self, redis_client: redis.Redis):
        self.redis = redis_client
        self.prediction_service = PredictionService()
    
    def subscribe_location_received(self):
        """위치 데이터 수신 이벤트 구독"""
        pubsub = self.redis.pubsub()
        pubsub.subscribe('location.received')
        
        for message in pubsub.listen():
            if message['type'] == 'message':
                event = json.loads(message['data'])
                self.handle_location_received(event)
    
    def handle_location_received(self, event: dict):
        """위치 데이터 수신 처리"""
        location_log = event['payload']['locationLog']
        
        # AI 예측 수행
        prediction = self.prediction_service.predict(
            patient_id=location_log['patientId'],
            location=location_log
        )
        
        # 예측 결과 이벤트 발행
        self.publish_prediction(prediction)
    
    def publish_prediction(self, prediction: dict):
        """예측 결과 이벤트 발행"""
        event = {
            'type': 'ai.prediction',
            'payload': {
                'patientId': prediction['patientId'],
                'riskScore': prediction['riskScore'],
                'isAnomaly': prediction['isAnomaly'],
                'predictionId': prediction['id'],
            },
            'timestamp': prediction['timestamp'],
            'source': 'carelink-ai-service',
        }
        self.redis.publish('ai.prediction', json.dumps(event))
```

**Geo-fencing 서비스 (F4):**

```typescript
// carelink-geofencing-service/src/lib/events/subscriber.ts

import { EventBus } from '@/lib/events/event-bus';
import { checkGeofenceExit } from '@/lib/geofencing/engine';

export function startGeofencingWorker(eventBus: EventBus) {
  // 위치 데이터 수신 이벤트 구독
  eventBus.subscribe<LocationReceivedEvent>(
    'location.received',
    async (event) => {
      const { locationLog } = event.payload;
      
      // Geo-fence 이탈 체크
      const exitResult = await checkGeofenceExit(
        locationLog.patientId,
        locationLog
      );
      
      if (exitResult.exited) {
        // 이탈 감지 시 경보 이벤트 발행
        await eventBus.publish<GeofenceExitEvent>({
          type: 'geofence.exit',
          payload: {
            patientId: locationLog.patientId,
            geoFenceId: exitResult.geoFenceId,
            location: {
              latitude: locationLog.latitude,
              longitude: locationLog.longitude,
              timestamp: locationLog.timestamp,
            },
          },
          timestamp: new Date().toISOString(),
          source: 'carelink-geofencing-service',
        });
      }
    }
  );
}
```

**긴급 신고 서비스 (F5):**

```typescript
// carelink-emergency-service/src/lib/events/subscriber.ts

import { EventBus } from '@/lib/events/event-bus';
import { createEmergencyReport } from '@/lib/emergency/reporter';

export function startEmergencyWorker(eventBus: EventBus) {
  // Geo-fence 이탈 이벤트 구독
  eventBus.subscribe<GeofenceExitEvent>(
    'geofence.exit',
    async (event) => {
      // 자동 긴급 신고 설정 확인
      const shouldAutoReport = await checkAutoReportSetting(
        event.payload.patientId
      );
      
      if (shouldAutoReport) {
        await createEmergencyReport({
          patientId: event.payload.patientId,
          triggerType: 'geofence_exit',
          location: event.payload.location,
        });
      }
    }
  );
  
  // AI 위험 점수 이벤트 구독
  eventBus.subscribe<AIPredictionEvent>(
    'ai.prediction',
    async (event) => {
      if (event.payload.riskScore >= 0.8) {
        // 자동 긴급 신고 설정 확인
        const shouldAutoReport = await checkAutoReportSetting(
          event.payload.patientId
        );
        
        if (shouldAutoReport) {
          await createEmergencyReport({
            patientId: event.payload.patientId,
            triggerType: 'ai_high_risk',
            location: await getLatestLocation(event.payload.patientId),
            riskScore: event.payload.riskScore,
          });
        }
      }
    }
  );
}
```

### 5.3 HTTP API 통신 (선택사항)

이벤트 기반 통신 외에도 직접 HTTP API 호출이 필요한 경우:

**메인 플랫폼 → AI 서비스:**

```typescript
// carelink-main/src/lib/ai/client.ts

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8000';

export async function getRiskScore(
  patientId: string,
  location: LocationLog
): Promise<number> {
  const response = await fetch(`${AI_SERVICE_URL}/api/v1/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patientId,
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
        timestamp: location.timestamp.toISOString(),
      },
    }),
  });
  
  const data = await response.json();
  return data.prediction.riskScore;
}
```

---

## 6. 개발 및 테스트 전략

### 6.1 개발 환경 설정

#### 6.1.1 Windows 로컬 개발 환경

**필수 사전 설치:**
- Node.js 18+ (Next.js 서비스용)
- Python 3.10+ (AI 서비스용)
- Redis for Windows (이벤트 버스용)
  - 다운로드: https://github.com/microsoftarchive/redis/releases
  - 또는 WSL2를 통한 Redis 설치

**각 서비스 독립 실행 (PowerShell):**

```powershell
# 터미널 1: Redis 서버 시작
redis-server

# 터미널 2: 메인 플랫폼
cd carelink-main
npm run dev  # 포트 3000

# 터미널 3: AI 서비스
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1  # 가상환경 활성화
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 터미널 4: Geo-fencing 서비스
cd carelink-geofencing-service
npm run dev  # 포트 3001

# 터미널 5: 긴급 신고 서비스
cd carelink-emergency-service
npm run dev  # 포트 3002
```

**통합 실행 스크립트 사용 (권장):**

```powershell
# 모든 서비스를 한 번에 시작
.\scripts\start-local.ps1

# 또는 한 터미널에서 모든 서비스 실행
.\scripts\start-local-single.ps1

# 서비스 종료
.\scripts\stop-local.ps1

# 헬스 체크
.\scripts\health-check-local.ps1
```

**환경 변수 설정:**

Windows 환경에서 환경 변수는 `.env.local` 파일 또는 시스템 환경 변수로 설정합니다.

```env
# .env.shared (루트 디렉토리 - 공통 설정)
REDIS_URL=redis://localhost:6379
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# carelink-ai-service/.env
REDIS_URL=redis://localhost:6379
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}
PORT=8000

# carelink-geofencing-service/.env.local
REDIS_URL=redis://localhost:6379
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}
PORT=3001

# carelink-emergency-service/.env.local
REDIS_URL=redis://localhost:6379
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}
PORT=3002
CONTROL_CENTER_API_URL=https://...
```

**환경 변수 자동 생성:**

```powershell
# 환경 변수 파일 자동 생성 스크립트 실행
.\scripts\setup-env.ps1
```

#### 6.1.2 Windows 환경 설정 스크립트

**초기 설정:**

```powershell
# 1. 필수 도구 확인
.\scripts\check-requirements.ps1

# 2. Python 가상환경 설정
.\scripts\setup-python-venv.ps1

# 3. 환경 변수 파일 생성
.\scripts\setup-env.ps1

# 4. Redis 연결 확인
.\scripts\check-redis.ps1
```

**자동화된 실행:**

모든 서비스를 자동으로 시작하는 스크립트가 제공됩니다:
- `scripts/start-local.ps1`: 각 서비스를 별도 PowerShell 창에서 실행
- `scripts/start-local-single.ps1`: 한 터미널에서 모든 서비스를 백그라운드 작업으로 실행

### 6.2 테스트 전략

#### 6.2.1 단위 테스트

**각 서비스별 독립 테스트:**

```bash
# AI 서비스
cd carelink-ai-service
pytest tests/

# Geo-fencing 서비스
cd carelink-geofencing-service
npm test

# 긴급 신고 서비스
cd carelink-emergency-service
npm test
```

#### 6.2.2 통합 테스트

**이벤트 기반 통합 테스트:**

```typescript
// tests/integration/event-flow.test.ts

import { EventBus } from '@/lib/events/event-bus';
import { startGeofencingWorker } from '@/lib/geofencing/worker';
import { startAIPredictionWorker } from '@/lib/ai/worker';

describe('Event Flow Integration', () => {
  let eventBus: EventBus;
  
  beforeEach(() => {
    eventBus = new InMemoryEventBus();
    startGeofencingWorker(eventBus);
    startAIPredictionWorker(eventBus);
  });
  
  it('should trigger geofence exit and AI prediction on location received', async () => {
    // 위치 데이터 수신 이벤트 발행
    await eventBus.publish({
      type: 'location.received',
      payload: {
        locationLog: {
          patientId: 'patient-1',
          latitude: 37.5675,
          longitude: 126.9780,
        },
      },
    });
    
    // Geo-fence 이탈 이벤트 확인
    await waitForEvent('geofence.exit', 2000);
    
    // AI 예측 이벤트 확인
    await waitForEvent('ai.prediction', 1500);
  });
});
```

#### 6.2.3 E2E 테스트

**전체 플로우 테스트:**

```typescript
// tests/e2e/location-to-alert.test.ts

describe('Location to Alert E2E', () => {
  it('should process location data and trigger alerts', async () => {
    // 1. 위치 데이터 전송
    const response = await fetch('http://localhost:3000/api/location/receive', {
      method: 'POST',
      body: JSON.stringify({
        deviceId: 'device-1',
        location: {
          latitude: 37.5675,
          longitude: 126.9780,
        },
      }),
    });
    
    expect(response.status).toBe(201);
    
    // 2. Geo-fence 이탈 확인 (2초 이내)
    await wait(2000);
    const alerts = await fetch('http://localhost:3001/api/v1/alerts?patientId=patient-1');
    expect(alerts.length).toBeGreaterThan(0);
    
    // 3. AI 예측 확인 (1.5초 이내)
    await wait(1500);
    const predictions = await fetch('http://localhost:8000/api/v1/predictions?patientId=patient-1');
    expect(predictions.length).toBeGreaterThan(0);
  });
});
```

### 6.3 모의 서비스 (Mock Services)

**개발 중 다른 서비스가 준비되지 않은 경우:**

```typescript
// carelink-main/src/lib/events/mock-event-bus.ts

export class MockEventBus implements EventBus {
  private handlers: Map<string, Function[]> = new Map();
  
  async publish<T>(event: T): Promise<void> {
    const eventType = (event as any).type;
    const handlers = this.handlers.get(eventType) || [];
    
    // 모의 처리 (로깅만)
    console.log('[Mock Event Bus] Published:', eventType);
    
    // 핸들러 실행 (비동기)
    handlers.forEach(handler => {
      handler(event).catch(console.error);
    });
  }
  
  subscribe<T>(eventType: string, handler: (event: T) => Promise<void>): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
  }
}
```

---

## 7. 배포 전략

### 7.1 로컬 개발 환경 아키텍처

```
┌─────────────────────────────────────────────────────────────┐
│                    Windows 로컬 개발 환경                       │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │  메인 플랫폼  │  │  AI 서비스    │  │ Geo-fencing │      │
│  │  (Next.js)   │  │  (FastAPI)   │  │  서비스     │      │
│  │  Port: 3000  │  │  Port: 8000  │  │  Port: 3001 │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┼──────────────────┘              │
│                           │                                  │
│                    ┌──────▼──────┐                           │
│                    │ Local Redis │                           │
│                    │ Port: 6379  │                           │
│                    └──────┬──────┘                           │
│                           │                                  │
│                    ┌──────▼──────┐                           │
│                    │  Supabase  │                           │
│                    │ (Database)  │                           │
│                    └─────────────┘                           │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 로컬 실행 방법

#### 7.2.1 수동 실행

**각 서비스를 별도 터미널에서 실행:**

```powershell
# PowerShell 터미널 1: Redis
redis-server

# PowerShell 터미널 2: 메인 플랫폼
cd carelink-main
npm run dev

# PowerShell 터미널 3: AI 서비스
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# PowerShell 터미널 4: Geo-fencing 서비스
cd carelink-geofencing-service
npm run dev

# PowerShell 터미널 5: 긴급 신고 서비스
cd carelink-emergency-service
npm run dev
```

#### 7.2.2 자동화 스크립트 사용 (권장)

**통합 시작 스크립트:**

```powershell
# 모든 서비스를 별도 창에서 시작
.\scripts\start-local.ps1

# 또는 한 터미널에서 모든 서비스 시작 (백그라운드)
.\scripts\start-local-single.ps1
```

**서비스 종료:**

```powershell
.\scripts\stop-local.ps1
```

**헬스 체크:**

```powershell
.\scripts\health-check-local.ps1
```

### 7.3 환경 변수 관리

**자동 환경 변수 설정:**

```powershell
# 환경 변수 파일 자동 생성
.\scripts\setup-env.ps1
```

**수동 설정:**

각 서비스의 `.env` 또는 `.env.local` 파일을 직접 편집하여 설정합니다.

---

## 8. 단계별 구현 계획

### 8.1 Phase 1: 인프라 구축 (1-2주)

**목표:** 기본 인프라 및 이벤트 버스 구축

**작업 항목:**
- [ ] 프로젝트 구조 생성
  - [ ] `carelink-ai-service` 프로젝트 생성
  - [ ] `carelink-geofencing-service` 프로젝트 생성
  - [ ] `carelink-emergency-service` 프로젝트 생성
- [ ] 이벤트 버스 구현
  - [ ] In-Memory Event Bus (개발용)
  - [ ] Redis Pub/Sub (프로덕션용)
- [ ] 공유 타입 정의
  - [ ] 이벤트 타입 정의
  - [ ] 공통 스키마 정의
- [ ] 개발 환경 설정
  - [ ] Docker Compose 설정
  - [ ] 환경 변수 설정

**산출물:**
- 프로젝트 구조
- 이벤트 버스 구현
- 개발 환경 문서

---

### 8.2 Phase 2: AI 서비스 개발 (3-4주)

**목표:** AI 배회 패턴 분석 서비스 독립 개발

**작업 항목:**
- [ ] FastAPI 프로젝트 설정
- [ ] AI 모델 개발
  - [ ] LSTM/GRU 모델 구현
  - [ ] Isolation Forest 모델 구현
- [ ] 예측 API 구현
  - [ ] `POST /api/v1/predict` 엔드포인트
  - [ ] 데이터 전처리 로직
- [ ] 이벤트 구독 구현
  - [ ] `location.received` 이벤트 구독
  - [ ] 예측 결과 이벤트 발행
- [ ] 단위 테스트 및 통합 테스트

**산출물:**
- AI 서비스 (독립 실행 가능)
- 예측 API 문서
- 테스트 리포트

---

### 8.3 Phase 3: Geo-fencing 서비스 개발 (2-3주)

**목표:** Geo-fencing 경보 서비스 독립 개발

**작업 항목:**
- [ ] Next.js 프로젝트 설정
- [ ] Geo-fencing 엔진 구현
  - [ ] Circle 이탈 감지
  - [ ] Polygon 이탈 감지
- [ ] API 엔드포인트 구현
  - [ ] Geo-fence CRUD API
  - [ ] 이탈 체크 API
  - [ ] 경보 로그 API
- [ ] 이벤트 구독 구현
  - [ ] `location.received` 이벤트 구독
  - [ ] `geofence.exit` 이벤트 발행
- [ ] 단위 테스트 및 통합 테스트

**산출물:**
- Geo-fencing 서비스 (독립 실행 가능)
- API 문서
- 테스트 리포트

---

### 8.4 Phase 4: 긴급 신고 서비스 개발 (2-3주)

**목표:** 긴급 신고 및 구조 요청 서비스 독립 개발

**작업 항목:**
- [ ] Next.js 프로젝트 설정
- [ ] 긴급 신고 API 구현
  - [ ] 신고 생성 API
  - [ ] 신고 상태 관리 API
- [ ] 관제센터 연동
  - [ ] REST API 클라이언트
  - [ ] WebSocket 클라이언트 (선택사항)
- [ ] 이벤트 구독 구현
  - [ ] `geofence.exit` 이벤트 구독
  - [ ] `ai.prediction` 이벤트 구독
  - [ ] `emergency.triggered` 이벤트 발행
- [ ] 단위 테스트 및 통합 테스트

**산출물:**
- 긴급 신고 서비스 (독립 실행 가능)
- API 문서
- 테스트 리포트

---

### 8.5 Phase 5: 통합 및 테스트 (2-3주)

**목표:** 모든 서비스를 통합하고 E2E 테스트

**작업 항목:**
- [ ] 메인 플랫폼 이벤트 발행 연동
  - [ ] `location.received` 이벤트 발행 확인
- [ ] 서비스 간 통신 테스트
  - [ ] 이벤트 기반 통신 테스트
  - [ ] HTTP API 통신 테스트 (필요한 경우)
- [ ] E2E 테스트
  - [ ] 전체 플로우 테스트
  - [ ] 성능 테스트
- [ ] 문서화
  - [ ] API 문서 작성
  - [ ] 배포 가이드 작성

**산출물:**
- 통합 테스트 리포트
- 배포 가이드
- 운영 가이드

---

### 8.6 Phase 6: 배포 및 모니터링 (1-2주)

**목표:** 프로덕션 환경 배포 및 모니터링 설정

**작업 항목:**
- [ ] 프로덕션 환경 설정
  - [ ] 각 서비스 배포
  - [ ] 환경 변수 설정
- [ ] 모니터링 설정
  - [ ] 로깅 설정
  - [ ] 메트릭 수집
  - [ ] 알림 설정
- [ ] 성능 최적화
  - [ ] 캐싱 전략
  - [ ] 데이터베이스 최적화

**산출물:**
- 프로덕션 배포
- 모니터링 대시보드
- 운영 문서

---

## 9. 장점 및 고려사항

### 9.1 장점

1. **독립적 개발**
   - 각 팀이 병렬 개발 가능
   - 서비스별 기술 스택 선택 자유도

2. **독립적 배포**
   - 서비스별 배포 주기 분리
   - 롤백 시 영향 범위 최소화

3. **확장성**
   - 서비스별 독립적 스케일링
   - 리소스 최적화

4. **장애 격리**
   - 한 서비스 장애가 다른 서비스에 영향 최소화
   - 부분적 서비스 중단 가능

### 9.2 고려사항

1. **통신 복잡도**
   - 이벤트 기반 통신 이해 필요
   - 디버깅 복잡도 증가

2. **데이터 일관성**
   - 분산 트랜잭션 관리 필요
   - 최종 일관성 (Eventual Consistency) 수용

3. **운영 복잡도**
   - 다중 서비스 모니터링
   - 로그 집계 및 분석

4. **초기 개발 비용**
   - 인프라 구축 시간
   - 통합 테스트 시간

---

## 10. 체크리스트

### Phase 1: 인프라 구축
- [ ] 프로젝트 구조 생성
- [ ] 이벤트 버스 구현
- [ ] 공유 타입 정의
- [ ] 개발 환경 설정

### Phase 2: AI 서비스
- [ ] FastAPI 프로젝트 설정
- [ ] AI 모델 개발
- [ ] 예측 API 구현
- [ ] 이벤트 구독 구현
- [ ] 테스트 완료

### Phase 3: Geo-fencing 서비스
- [ ] Next.js 프로젝트 설정
- [ ] Geo-fencing 엔진 구현
- [ ] API 엔드포인트 구현
- [ ] 이벤트 구독 구현
- [ ] 테스트 완료

### Phase 4: 긴급 신고 서비스
- [ ] Next.js 프로젝트 설정
- [ ] 긴급 신고 API 구현
- [ ] 관제센터 연동
- [ ] 이벤트 구독 구현
- [ ] 테스트 완료

### Phase 5: 통합 및 테스트
- [ ] 메인 플랫폼 연동
- [ ] 서비스 간 통신 테스트
- [ ] E2E 테스트
- [ ] 문서화

### Phase 6: 배포 및 모니터링
- [ ] 프로덕션 환경 설정
- [ ] 모니터링 설정
- [ ] 성능 최적화

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀

