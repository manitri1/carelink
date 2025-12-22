# CareLink 플랫폼 시스템 통합 설계 문서

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼 (CareLink)  
**작성일:** 2025년 11월  
**버전:** 2.0  
**참조 문서:** 
- [작업 계획서](./task.md)
- [기기 등록 가이드](./ss_smarttag.md)
- [기기 연동 현황](./DEVICE_INTEGRATION_STATUS.md)
- [Geo-fencing 경보 시스템](./GEOFENCING_ALERT_DESIGN.md)
- [AI 배회 패턴 분석 시스템](./AI_WANDERING_PATTERN_DESIGN.md)

---

## 📋 목차

1. [CareLink 플랫폼 개요](#1-carelink-플랫폼-개요)
2. [통합 개요](#2-통합-개요)
3. [시스템 아키텍처](#3-시스템-아키텍처)
4. [데이터 흐름](#4-데이터-흐름)
5. [통합 전략](#5-통합-전략)
6. [이벤트 처리 우선순위](#6-이벤트-처리-우선순위)
7. [CareLink 플랫폼 통합](#7-carelink-플랫폼-통합)
8. [구현 계획](#8-구현-계획)
9. [성능 최적화](#9-성능-최적화)
10. [에러 처리 및 복구](#10-에러-처리-및-복구)

---

## 1. CareLink 플랫폼 개요

### 1.1 CareLink 플랫폼 소개

**CareLink**는 AI 기반 치매 실종 예방·구조 플랫폼으로, 실시간 위치 추적, AI 예측, Geo-fencing 경보, 긴급 신고, 최적 수색 경로 제공 등 종합적인 안전 서비스를 제공합니다.

### 1.2 CareLink 핵심 기능 모듈

| 모듈 | 기능명 | 설명 | 상태 |
|------|--------|------|------|
| **F1** | 인증 및 권한 관리 | OAuth2.0, JWT, RBAC | ✅ 완료 |
| **F2** | 위치 데이터 수집 | 스마트 태그/워치 위치 수신 및 저장 | ✅ 완료 |
| **F3** | AI 배회 패턴 분석 | LSTM/GRU 기반 위험 예측 | 🚧 설계 완료 |
| **F4** | Geo-fencing 경보 | 안전 구역 이탈 감지 및 알림 | 🚧 설계 완료 |
| **F5** | 긴급 신고 및 구조 요청 | 경찰/지자체 관제 연동 | 📋 계획 |
| **F6** | 최적 수색 경로 엔진 (OSPE) | AI 기반 수색 경로 생성 | 📋 계획 |
| **F7** | 대시보드 | 실시간 위치 모니터링 | ✅ 완료 |
| **F8** | 보호자 관리 | 환자 등록 및 정보 관리 | ✅ 완료 |
| **F9** | 설정 페이지 | 계정 및 알림 설정 | ✅ 완료 |

### 1.3 통합 목표

본 문서는 CareLink 플랫폼의 핵심 모듈(F2, F3, F4)을 효율적으로 통합하고, 향후 확장될 모듈(F5, F6)과의 연동을 고려한 통합 아키텍처를 제시합니다.

---

## 2. 통합 개요

### 2.1 통합 목적

Smart Device 위치 데이터 수집(F2), Geo-fencing 경보 시스템(F4), AI 배회 패턴 분석 시스템(F3)을 CareLink 플랫폼에 효율적으로 통합하여:

- **실시간 모니터링:** 위치 데이터 수신 즉시 다중 검증 수행
- **계층적 경보:** Geo-fencing (즉시) → AI 예측 (위험 점수) 순차 처리
- **데이터 일관성:** 단일 진입점에서 데이터 저장 및 분산 처리
- **확장성:** 각 시스템이 독립적으로 확장 가능한 구조
- **플랫폼 통합:** CareLink의 다른 모듈(대시보드, 긴급 신고 등)과 원활한 연동

### 2.2 통합 시스템 구성

```
┌─────────────────────────────────────────────────────────────┐
│                    위치 데이터 수신 계층                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ SmartThings  │  │   Traccar    │  │   수동 전송   │     │
│  │ Webhook      │  │   Webhook    │  │   (테스트)   │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                  │              │
│         └─────────────────┼─────────────────┘              │
│                           │                                  │
│  ┌────────────────────────────────────────────────────┐   │
│  │  POST /api/webhooks/smartthings                    │   │
│  │  POST /api/webhooks/traccar                        │   │
│  │  POST /api/location/receive (통합 엔드포인트)        │   │
│  └────────────────────┬───────────────────────────────┘   │
└────────────────────────┼──────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│              위치 서비스 추상화 계층 (LocationProcessor)        │
│  ┌────────────────────────────────────────────────────┐   │
│  │  LocationProcessor                                 │   │
│  │  ├─ 서비스 제공자 자동 감지                          │   │
│  │  ├─ 어댑터 선택 (SmartTagAdapter / TraccarAdapter) │   │
│  │  └─ 데이터 변환 및 검증                             │   │
│  └────────────────────┬───────────────────────────────┘   │
│                        │                                    │
│                        ▼                                    │
┌─────────────────────────────────────────────────────────────┐
│              위치 데이터 처리 및 저장 계층                    │
│  ┌────────────────────────────────────────────────────┐   │
│  │  1. 데이터 검증 및 정규화                           │   │
│  │  2. 데이터베이스 저장 (Supabase)                    │   │
│  │  3. 기기 상태 업데이트                              │   │
│  └────────────────────┬───────────────────────────────┘   │
│                        │                                    │
│                        ▼                                    │
│  ┌────────────────────────────────────────────────────┐   │
│  │         이벤트 발행 (Event Bus)                      │   │
│  │  - location.received (위치 데이터 수신 완료)          │   │
│  └────────────────────┬───────────────────────────────┘   │
└────────────────────────┼────────────────────────────────────┘
                         │
         ┌───────────────┼───────────────┐
         │               │               │
         ▼               ▼               ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Geo-fencing  │  │  AI 예측     │  │  대시보드     │
│  엔진        │  │  엔진        │  │  업데이트     │
└──────┬───────┘  └──────┬───────┘  └──────┬───────┘
       │                 │                  │
       ▼                 ▼                  ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ 경보 트리거   │  │ 위험 점수     │  │ 실시간 표시   │
│ (즉시 알림)  │  │ 계산 및 알림  │  │              │
└──────────────┘  └──────────────┘  └──────────────┘
```

### 2.3 핵심 통합 원칙

1. **단일 진입점 (Single Entry Point)**
   - 모든 위치 데이터는 `/api/location/receive`를 통해 수신
   - 데이터 검증 및 저장은 한 번만 수행

2. **비동기 이벤트 처리**
   - 데이터 저장 후 이벤트 발행
   - Geo-fencing과 AI 예측은 병렬 처리

3. **우선순위 기반 처리**
   - Geo-fencing: 즉시 처리 (≤ 2초)
   - AI 예측: 백그라운드 처리 (≤ 1.5초)

4. **독립적 확장성**
   - 각 시스템은 독립적으로 배포 및 확장 가능
   - 이벤트 기반 통신으로 느슨한 결합 유지

---

## 3. 시스템 아키텍처

### 3.1 CareLink 플랫폼 전체 아키텍처

```
┌──────────────────────────────────────────────────────────────┐
│                    CareLink 플랫폼 프론트엔드                  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   대시보드    │  │  보호자 관리  │  │   설정 페이지 │      │
│  │   (F7)       │  │  (F8)        │  │  (F9)        │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┼──────────────────┘              │
│                           │                                  │
│                    Next.js App Router                        │
└───────────────────────────┼──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    CareLink API Gateway                        │
│  ┌────────────────────────────────────────────────────┐     │
│  │  인증 및 권한 관리 (F1)                              │     │
│  │  - OAuth2.0, JWT, RBAC                              │     │
│  └────────────────────────────────────────────────────┘     │
└───────────────────────────┬──────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    핵심 서비스 계층                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ 위치 데이터   │  │ Geo-fencing  │  │  AI 예측     │      │
│  │ 수집 (F2)    │  │ 경보 (F4)    │  │  (F3)        │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │              │
│         └─────────────────┼──────────────────┘              │
│                           │                                  │
│                    이벤트 버스 (Event Bus)                    │
└───────────────────────────┼──────────────────────────────────┘
                            │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  데이터베이스  │    │  알림 서비스  │    │  외부 연동    │
│  (Supabase)  │    │  (푸시/이메일)│    │  (경찰/지자체)│
└──────────────┘    └──────────────┘    └──────────────┘
```

### 3.2 핵심 모듈 통합 아키텍처

```
┌──────────────────────────────────────────────────────────────┐
│                        프론트엔드 계층                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   대시보드    │  │  Geo-fence   │  │   기기 관리   │      │
│  │   (지도)     │  │   설정       │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└──────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌──────────────────────────────────────────────────────────────┐
│                    Next.js API Routes 계층                     │
│  ┌────────────────────────────────────────────────────┐     │
│  │  POST /api/location/receive (통합 엔드포인트)        │     │
│  │  ├─ LocationProcessor를 통한 서비스 자동 감지       │     │
│  │  ├─ 어댑터를 통한 데이터 변환                        │     │
│  │  ├─ 데이터 검증 및 저장                             │     │
│  │  └─ 이벤트 발행                                     │     │
│  └────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────┐     │
│  │  POST /api/webhooks/smartthings                    │     │
│  │  POST /api/webhooks/traccar                        │     │
│  │  └─ LocationProcessor를 통한 통합 처리              │     │
│  └────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────┐     │
│  │  GET /api/geofences                                │     │
│  │  POST /api/geofences                               │     │
│  └────────────────────────────────────────────────────┘     │
│  ┌────────────────────────────────────────────────────┐     │
│  │  POST /api/ai/predict                              │     │
│  │  GET /api/ai/models                                │     │
│  └────────────────────────────────────────────────────┘     │
└───────────────────────────┬──────────────────────────────────┘
                            │
         ┌───────────────────┼───────────────────┐
         │                   │                   │
         ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  이벤트 버스   │    │  데이터베이스  │    │  AI 서비스    │
│  (Event Bus) │    │  (Supabase)  │    │  (FastAPI)   │
└──────┬───────┘    └──────────────┘    └──────┬───────┘
       │                                        │
       ├───────────────┐                      │
       │               │                      │
       ▼               ▼                      ▼
┌──────────────┐  ┌──────────────┐    ┌──────────────┐
│ Geo-fencing  │  │  알림 서비스  │    │  모델 서빙    │
│  워커        │  │  (푸시/이메일)│    │  (PyTorch)   │
└──────────────┘  └──────────────┘    └──────────────┘
```

### 3.3 컴포넌트 상세 구조

#### 2.2.1 위치 데이터 수신 계층

**현재 구현:**
- `POST /api/location/receive` - 수동 데이터 전송
- 데이터 검증 및 Supabase 저장

**향후 확장:**
- SmartThings Find API 연동 (백그라운드 서비스)
- 웹훅 수신 엔드포인트 (`POST /api/webhooks/smartthings`)

#### 2.2.2 이벤트 버스 계층

**구현 방식:**
```typescript
// src/lib/events/event-bus.ts

export type LocationReceivedEvent = {
  type: 'location.received';
  payload: {
    locationLog: LocationLog;
    patientId: string;
    deviceId: string;
  };
};

export type GeofenceExitEvent = {
  type: 'geofence.exit';
  payload: {
    patientId: string;
    geoFenceId: string;
    location: LocationLog;
  };
};

export type AIPredictionEvent = {
  type: 'ai.prediction';
  payload: {
    patientId: string;
    riskScore: number;
    isAnomaly: boolean;
  };
};

// 이벤트 버스 인터페이스
export interface EventBus {
  publish<T>(event: T): Promise<void>;
  subscribe<T>(
    eventType: string,
    handler: (event: T) => Promise<void>
  ): void;
  unsubscribe(eventType: string, handler: Function): void;
}
```

**구현 옵션:**
1. **In-Memory Event Bus (개발/소규모)**
   - Node.js EventEmitter 기반
   - 단순하고 빠름
   - 서버 재시작 시 이벤트 손실

2. **Redis Pub/Sub (프로덕션 권장)**
   - 분산 환경 지원
   - 이벤트 영속성
   - 확장성 우수

3. **Message Queue (대규모)**
   - RabbitMQ, AWS SQS
   - 보장된 전달
   - 재시도 및 DLQ 지원

#### 2.2.3 Geo-fencing 워커

```typescript
// src/lib/geofencing/worker.ts

import { EventBus } from '@/lib/events/event-bus';
import { triggerGeofenceCheck } from './alert-trigger';

export function startGeofencingWorker(eventBus: EventBus) {
  // 위치 데이터 수신 이벤트 구독
  eventBus.subscribe<LocationReceivedEvent>(
    'location.received',
    async (event) => {
      try {
        // Geo-fence 이탈 체크 (비동기, 블로킹하지 않음)
        await triggerGeofenceCheck(event.payload.locationLog);
      } catch (error) {
        console.error('[Geo-fencing Worker] 오류:', error);
        // 에러 로깅 및 알림
      }
    }
  );
}
```

#### 2.2.4 AI 예측 워커

```typescript
// src/lib/ai/worker.ts

import { EventBus } from '@/lib/events/event-bus';
import { predictRiskScore } from './predictor';

export function startAIWorker(eventBus: EventBus) {
  // 위치 데이터 수신 이벤트 구독
  eventBus.subscribe<LocationReceivedEvent>(
    'location.received',
    async (event) => {
      try {
        // AI 예측 수행 (비동기)
        const prediction = await predictRiskScore({
          patientId: event.payload.patientId,
          currentLocation: event.payload.locationLog,
        });

        // 위험 점수가 임계값을 초과하면 알림
        if (prediction.riskScore >= 0.6) {
          eventBus.publish<AIPredictionEvent>({
            type: 'ai.prediction',
            payload: {
              patientId: event.payload.patientId,
              riskScore: prediction.riskScore,
              isAnomaly: prediction.isAnomaly,
            },
          });
        }
      } catch (error) {
        console.error('[AI Worker] 오류:', error);
        // 에러 로깅
      }
    }
  );
}
```

---

## 4. 데이터 흐름

### 4.1 CareLink 플랫폼 내 위치 데이터 수신부터 경보까지 전체 흐름

```
[1] 위치 데이터 수신
    │
    ├─ SmartThings Find API (향후)
    ├─ 수동 전송 (현재)
    └─ 웹훅 (향후)
    │
    ▼
[2] POST /api/location/receive
    │
    ├─ 데이터 검증
    ├─ 데이터 정규화
    └─ Supabase 저장
    │
    ▼
[3] 이벤트 발행: location.received
    │
    ├─────────────────┬─────────────────┐
    │                 │                 │
    ▼                 ▼                 ▼
[4] Geo-fencing    [5] AI 예측       [6] 대시보드
    워커              워커              업데이트
    │                 │                 │
    ├─ Geo-fence     ├─ 최근 이력      └─ 실시간 표시
    │  조회           │   조회
    ├─ 이탈 감지      ├─ 특징 추출
    └─ 경보 트리거    ├─ 모델 예측
                     └─ 위험 점수 계산
    │                 │
    ▼                 ▼
[7] 경보 알림      [8] 위험 알림
    (즉시, ≤2초)      (위험 점수 ≥0.6)
    │                 │
    ├─ 푸시          ├─ 푸시
    ├─ 이메일        ├─ 이메일
    └─ SMS           └─ SMS
```

### 4.2 상세 데이터 흐름

#### 4.2.1 위치 데이터 수신 및 저장

```typescript
// src/app/api/location/receive/route.ts

export async function POST(request: NextRequest) {
  try {
    // 1. 요청 본문 파싱
    const body = await request.json();
    
    // 2. 데이터 검증
    const validation = validateLocationData(body.location);
    if (!validation.isValid) {
      return NextResponse.json(
        { error: validation.errors.join(', ') },
        { status: 400 }
      );
    }
    
    // 3. 데이터 정규화
    const normalizedData = normalizeLocationData(body);
    
    // 4. 데이터베이스 저장
    const locationLog = await saveLocationData(normalizedData);
    
    // 5. 이벤트 발행 (비동기, 블로킹하지 않음)
    eventBus.publish<LocationReceivedEvent>({
      type: 'location.received',
      payload: {
        locationLog,
        patientId: locationLog.patientId,
        deviceId: locationLog.deviceId,
      },
    }).catch(error => {
      console.error('[Location Receive] 이벤트 발행 실패:', error);
      // 이벤트 발행 실패는 위치 데이터 저장 성공에 영향을 주지 않음
    });
    
    // 6. 즉시 응답 반환
    return NextResponse.json(
      { success: true, locationLog },
      { status: 201 }
    );
  } catch (error) {
    // 에러 처리
  }
}
```

#### 4.2.2 Geo-fencing 처리 흐름

```typescript
// src/lib/geofencing/alert-trigger.ts

export async function triggerGeofenceCheck(
  locationLog: LocationLog
): Promise<void> {
  // 1. 환자의 활성화된 Geo-fence 조회
  const geoFences = await findActiveGeoFencesByPatientId(
    locationLog.patientId
  );
  
  if (geoFences.length === 0) {
    return; // Geo-fence가 없으면 체크 불필요
  }
  
  // 2. 이탈 감지
  const result = await checkGeoFenceExit(locationLog, geoFences);
  
  // 3. 이탈 감지 시 경보 처리
  if (result.exited) {
    for (const alert of result.alerts) {
      // 경보 로그 저장
      const alertLog = await saveGeofenceAlert({
        patientId: locationLog.patientId,
        geoFenceId: alert.geoFenceId,
        alertType: 'geofence_exit',
        location: {
          latitude: locationLog.latitude,
          longitude: locationLog.longitude,
          accuracy: locationLog.accuracy,
        },
        distance: alert.distance,
        timestamp: locationLog.timestamp,
      });
      
      // 알림 전송
      await sendGeofenceAlertNotification({
        patientId: locationLog.patientId,
        geoFence: result.exitedGeoFences.find(
          f => f.id === alert.geoFenceId
        )!,
        location: locationLog,
        alertLog,
      });
    }
  }
}
```

#### 4.2.3 AI 예측 처리 흐름

```typescript
// src/lib/ai/predictor.ts

export async function predictRiskScore(
  data: {
    patientId: string;
    currentLocation: LocationLog;
  }
): Promise<{
  riskScore: number;
  riskLevel: string;
  isAnomaly: boolean;
  details: any;
}> {
  // 1. 최근 위치 이력 조회 (시계열 분석용)
  const history = await findLocationLogsByPatientId(
    data.patientId,
    60 // 최근 60개 (5분, 5초 간격)
  );
  
  if (history.length < 10) {
    // 데이터가 부족하면 기본 위험 점수 반환
    return {
      riskScore: 0.0,
      riskLevel: 'low',
      isAnomaly: false,
      details: { reason: 'Insufficient data' },
    };
  }
  
  // 2. 데이터 전처리
  const processedData = preprocessLocationData(history);
  
  // 3. LSTM 모델 예측
  const lstmPrediction = await predictWithLSTM(processedData);
  
  // 4. Isolation Forest 이상 탐지
  const isolationResult = await detectAnomaly(processedData);
  
  // 5. 위험 점수 계산
  const riskScore = calculateRiskScore(
    lstmPrediction,
    isolationResult
  );
  
  // 6. 위험 등급 분류
  const riskLevel = classifyRiskLevel(riskScore);
  
  return {
    riskScore,
    riskLevel,
    isAnomaly: riskScore >= 0.6,
    details: {
      lstm: lstmPrediction,
      isolationForest: isolationResult,
    },
  };
}
```

---

## 5. 통합 전략

### 5.1 단계별 통합 계획

#### Phase 1: 기본 통합 (현재 → 2주)

**목표:** 위치 데이터 수신 시 Geo-fencing과 AI 예측을 병렬 처리

**구현 내용:**
- [ ] 이벤트 버스 구현 (In-Memory)
- [ ] 위치 데이터 수신 API에 이벤트 발행 추가
- [ ] Geo-fencing 워커 구현
- [ ] AI 예측 워커 구현 (기본 버전)

**우선순위:**
1. Geo-fencing 워커 (즉시 경보 필요)
2. 이벤트 버스
3. AI 예측 워커 (기본)

#### Phase 2: 성능 최적화 (2-4주)

**목표:** 처리 속도 개선 및 확장성 향상

**구현 내용:**
- [ ] Redis Pub/Sub로 이벤트 버스 전환
- [ ] AI 예측 캐싱 (최근 예측 결과 재사용)
- [ ] 배치 처리 최적화
- [ ] 모니터링 및 로깅 강화

#### Phase 3: SmartThings API 연동 (4-6주)

**목표:** 실제 기기에서 자동 데이터 수신

**구현 내용:**
- [ ] SmartThings Find API 연동
- [ ] 백그라운드 서비스 구현
- [ ] 웹훅 수신 엔드포인트
- [ ] 자동 위치 업데이트

### 5.2 통합 패턴

#### 5.2.1 이벤트 기반 아키텍처 (Event-Driven Architecture)

**장점:**
- 느슨한 결합: 각 시스템이 독립적으로 동작
- 확장성: 새로운 워커 추가 용이
- 비동기 처리: 블로킹 없이 병렬 처리

**구현:**
```typescript
// 이벤트 발행자 (Publisher)
eventBus.publish({
  type: 'location.received',
  payload: { locationLog, patientId, deviceId },
});

// 이벤트 구독자 (Subscriber)
eventBus.subscribe('location.received', async (event) => {
  // 처리 로직
});
```

#### 5.2.2 워커 패턴 (Worker Pattern)

**장점:**
- 백그라운드 처리: API 응답 시간에 영향 없음
- 독립적 확장: 각 워커를 별도 서비스로 분리 가능
- 에러 격리: 한 워커의 에러가 다른 워커에 영향 없음

**구현:**
```typescript
// 각 워커는 독립적인 프로세스/서비스로 실행 가능
startGeofencingWorker(eventBus);
startAIWorker(eventBus);
startDashboardUpdateWorker(eventBus);
```

#### 5.2.3 캐싱 전략

**Geo-fence 캐싱:**
- 환자별 활성 Geo-fence를 메모리에 캐싱
- TTL: 5분 (Geo-fence 변경 시 즉시 무효화)

**AI 예측 캐싱:**
- 최근 1분 내 동일 환자 예측 결과 재사용
- 위험 점수가 높은 경우 캐싱하지 않음 (항상 재계산)

---

## 6. 이벤트 처리 우선순위

### 6.1 우선순위 매트릭스

| 이벤트 타입 | 우선순위 | 처리 시간 목표 | 알림 필요성 |
|------------|---------|--------------|------------|
| `geofence.exit` | **Critical** | ≤ 2초 | 즉시 (푸시 + 이메일 + SMS) |
| `ai.prediction` (riskScore ≥ 0.8) | **High** | ≤ 1.5초 | 즉시 (푸시 + 이메일) |
| `ai.prediction` (riskScore ≥ 0.6) | **Medium** | ≤ 3초 | 즉시 (푸시) |
| `ai.prediction` (riskScore < 0.6) | **Low** | ≤ 5초 | 알림 없음 (로그만) |
| `location.received` | **Normal** | - | 알림 없음 |

### 6.2 처리 순서

```
위치 데이터 수신
    │
    ├─ [즉시] 데이터베이스 저장
    │
    ├─ [즉시] 이벤트 발행: location.received
    │
    ├─ [병렬 1] Geo-fencing 체크 (우선순위: Critical)
    │   │
    │   ├─ 이탈 감지 시
    │   │   ├─ 경보 로그 저장
    │   │   └─ 즉시 알림 전송 (≤ 2초)
    │   │
    │   └─ 이탈 없음 → 종료
    │
    └─ [병렬 2] AI 예측 (우선순위: Medium/Low)
        │
        ├─ 데이터 전처리
        ├─ 모델 예측
        ├─ 위험 점수 계산
        │
        ├─ 위험 점수 ≥ 0.6
        │   ├─ 경보 로그 저장
        │   └─ 알림 전송 (≤ 3초)
        │
        └─ 위험 점수 < 0.6
            └─ 로그만 저장
```

### 6.3 타임아웃 및 재시도

**Geo-fencing:**
- 타임아웃: 2초
- 재시도: 없음 (즉시 실패 처리)
- 실패 시: 에러 로깅 및 관리자 알림

**AI 예측:**
- 타임아웃: 5초
- 재시도: 1회 (3초 후)
- 실패 시: 기본 위험 점수(0.0) 반환 및 에러 로깅

---

## 7. CareLink 플랫폼 통합

### 7.1 대시보드(F7) 통합

**통합 포인트:**
- 위치 데이터 수신 시 대시보드 실시간 업데이트
- Geo-fence 이탈 알림을 대시보드에 표시
- AI 위험 점수를 대시보드 위젯으로 표시

**구현:**
```typescript
// src/lib/dashboard/worker.ts

export function startDashboardWorker(eventBus: EventBus) {
  // 위치 데이터 수신 이벤트 구독
  eventBus.subscribe<LocationReceivedEvent>(
    'location.received',
    async (event) => {
      // WebSocket을 통해 대시보드에 실시간 업데이트 전송
      await broadcastToDashboard({
        type: 'location.update',
        patientId: event.payload.patientId,
        location: event.payload.locationLog,
      });
    }
  );

  // Geo-fence 이탈 이벤트 구독
  eventBus.subscribe<GeofenceExitEvent>(
    'geofence.exit',
    async (event) => {
      // 대시보드에 경보 표시
      await broadcastToDashboard({
        type: 'alert.geofence_exit',
        patientId: event.payload.patientId,
        geoFenceId: event.payload.geoFenceId,
        location: event.payload.location,
      });
    }
  );

  // AI 예측 이벤트 구독
  eventBus.subscribe<AIPredictionEvent>(
    'ai.prediction',
    async (event) => {
      // 위험 점수 업데이트
      await broadcastToDashboard({
        type: 'risk.update',
        patientId: event.payload.patientId,
        riskScore: event.payload.riskScore,
        isAnomaly: event.payload.isAnomaly,
      });
    }
  );
}
```

### 7.2 긴급 신고 시스템(F5) 통합

**통합 포인트:**
- Geo-fence 이탈 또는 AI 위험 점수 ≥ 0.8 시 긴급 신고 자동 트리거 옵션
- 긴급 신고 시 위치 데이터 자동 전송
- 수색 경로 생성에 AI 예측 결과 활용

**이벤트 확장:**
```typescript
export type EmergencyAlertEvent = {
  type: 'emergency.triggered';
  payload: {
    patientId: string;
    triggerType: 'geofence_exit' | 'ai_high_risk' | 'manual';
    location: LocationLog;
    riskScore?: number;
    geoFenceId?: string;
  };
};

// 긴급 신고 워커
export function startEmergencyWorker(eventBus: EventBus) {
  // Geo-fence 이탈 시 긴급 신고 옵션
  eventBus.subscribe<GeofenceExitEvent>(
    'geofence.exit',
    async (event) => {
      // 설정에 따라 자동 긴급 신고
      const autoReport = await getEmergencySettings(event.payload.patientId);
      if (autoReport.enabled && autoReport.autoTriggerOnGeofenceExit) {
        await triggerEmergencyReport({
          patientId: event.payload.patientId,
          triggerType: 'geofence_exit',
          location: event.payload.location,
        });
      }
    }
  );

  // AI 위험 점수 ≥ 0.8 시 긴급 신고 옵션
  eventBus.subscribe<AIPredictionEvent>(
    'ai.prediction',
    async (event) => {
      if (event.payload.riskScore >= 0.8) {
        const autoReport = await getEmergencySettings(event.payload.patientId);
        if (autoReport.enabled && autoReport.autoTriggerOnHighRisk) {
          await triggerEmergencyReport({
            patientId: event.payload.patientId,
            triggerType: 'ai_high_risk',
            riskScore: event.payload.riskScore,
          });
        }
      }
    }
  );
}
```

### 7.3 최적 수색 경로 엔진(F6) 통합

**통합 포인트:**
- AI 예측 결과를 활용한 미래 위치 예측
- Geo-fence 이탈 시 수색 경로 자동 생성
- 실시간 위치 업데이트에 따른 경로 재계산

**구현:**
```typescript
// src/lib/search-path/worker.ts

export function startSearchPathWorker(eventBus: EventBus) {
  // 긴급 신고 발생 시 수색 경로 생성
  eventBus.subscribe<EmergencyAlertEvent>(
    'emergency.triggered',
    async (event) => {
      // AI 예측 결과 조회
      const aiPrediction = await getLatestAIPrediction(event.payload.patientId);
      
      // 최적 수색 경로 생성
      const searchPath = await generateOptimalSearchPath({
        lastKnownLocation: event.payload.location,
        predictedNextLocation: aiPrediction?.predictedNextLocation,
        searchRadius: 5000, // 5km 반경
      });

      // 경찰/지자체 관제 시스템에 전송
      await sendSearchPathToControlCenter({
        patientId: event.payload.patientId,
        searchPath,
        emergencyInfo: event.payload,
      });
    }
  );
}
```

### 7.4 보호자 관리 시스템(F8) 통합

**통합 포인트:**
- 환자 등록 시 기본 Geo-fence 자동 생성 옵션
- 환자별 알림 설정 관리
- 환자별 AI 모델 개인화 설정

**구현:**
```typescript
// 환자 등록 시 기본 Geo-fence 생성
export async function createPatientWithDefaultGeofence(
  patientData: PatientData,
  defaultGeofenceRadius: number = 100
) {
  // 환자 생성
  const patient = await createPatient(patientData);

  // 기본 Geo-fence 생성 (집 주소 기준)
  if (patientData.address) {
    const geoFence = await createGeoFence({
      patientId: patient.id,
      name: '기본 안전 구역',
      type: 'circle',
      geometry: {
        type: 'Point',
        coordinates: [patientData.address.longitude, patientData.address.latitude],
      },
      radius: defaultGeofenceRadius,
      isActive: true,
    });
  }

  return patient;
}
```

### 7.5 인증 및 권한 관리(F1) 통합

**통합 포인트:**
- 모든 API 요청에 JWT 토큰 검증
- 역할 기반 접근 제어 (보호자, 관제요원, 일반사용자)
- 환자별 데이터 접근 권한 관리

**구현:**
```typescript
// 모든 위치 데이터 관련 API에 권한 검증
export async function verifyPatientAccess(
  userId: string,
  patientId: string
): Promise<boolean> {
  // 보호자: 자신의 환자만 접근 가능
  // 관제요원: 모든 환자 접근 가능
  // 일반사용자: 접근 불가

  const user = await findUserById(userId);
  if (user.role === 'operator') {
    return true; // 관제요원은 모든 환자 접근 가능
  }

  if (user.role === 'caregiver') {
    const patient = await findPatientById(patientId);
    return patient?.userId === userId; // 자신의 환자만 접근
  }

  return false;
}
```

### 7.6 설정 페이지(F9) 통합

**통합 포인트:**
- Geo-fence 설정 UI
- AI 예측 알림 임계값 설정
- 긴급 신고 자동 트리거 설정

**구현:**
```typescript
// 설정 저장 시 이벤트 발행
export async function updateUserSettings(
  userId: string,
  settings: UserSettings
) {
  await saveUserSettings(userId, settings);

  // 설정 변경 이벤트 발행
  eventBus.publish({
    type: 'settings.updated',
    payload: {
      userId,
      settings,
    },
  });
}
```

---

## 8. 구현 계획

### 8.1 Phase 1: 기본 통합 (2주)

#### Week 1: 이벤트 버스 및 Geo-fencing 통합

**Day 1-2: 이벤트 버스 구현**
- [ ] `src/lib/events/event-bus.ts` 구현 (In-Memory)
- [ ] 이벤트 타입 정의
- [ ] 단위 테스트 작성

**Day 3-4: 위치 데이터 수신 API 수정**
- [ ] `POST /api/location/receive`에 이벤트 발행 추가
- [ ] 에러 처리 개선
- [ ] 통합 테스트

**Day 5: Geo-fencing 워커 구현**
- [ ] `src/lib/geofencing/worker.ts` 구현
- [ ] 이벤트 구독 및 처리
- [ ] 통합 테스트

#### Week 2: AI 예측 통합 및 테스트

**Day 1-3: AI 예측 워커 구현**
- [ ] `src/lib/ai/worker.ts` 구현
- [ ] AI 서비스 연동 (FastAPI 또는 로컬)
- [ ] 캐싱 로직 구현

**Day 4-5: 통합 테스트 및 최적화**
- [ ] 전체 시스템 통합 테스트
- [ ] 성능 테스트
- [ ] 에러 처리 검증

### 8.2 Phase 2: 성능 최적화 (2주)

#### Week 1: Redis Pub/Sub 전환

- [ ] Redis 설정 및 연결
- [ ] 이벤트 버스를 Redis Pub/Sub로 전환
- [ ] 분산 환경 테스트

#### Week 2: 캐싱 및 최적화

- [ ] Geo-fence 캐싱 구현
- [ ] AI 예측 캐싱 구현
- [ ] 성능 모니터링 도구 추가

### 8.3 Phase 3: SmartThings API 연동 (4-6주)

**참조:** [DEVICE_INTEGRATION_STATUS.md](./DEVICE_INTEGRATION_STATUS.md)

### 8.4 Phase 4: CareLink 플랫폼 통합 (2-3주)

**목표:** 다른 CareLink 모듈과의 통합 완성

**구현 내용:**
- [ ] 대시보드 실시간 업데이트 워커
- [ ] 긴급 신고 시스템 연동
- [ ] 최적 수색 경로 엔진 연동
- [ ] 보호자 관리 시스템 통합
- [ ] 설정 페이지 통합

---

## 9. 성능 최적화

### 9.1 데이터베이스 최적화

**인덱스:**
```sql
-- 위치 로그 조회 최적화
CREATE INDEX idx_location_logs_patient_timestamp 
ON location_logs(patient_id, timestamp DESC);

-- Geo-fence 조회 최적화
CREATE INDEX idx_geo_fences_patient_active 
ON geo_fences(patient_id, is_active) 
WHERE is_active = true;

-- 경보 로그 조회 최적화
CREATE INDEX idx_geofence_alerts_patient_timestamp 
ON geofence_alerts(patient_id, timestamp DESC);
```

**쿼리 최적화:**
- 최근 위치 이력 조회 시 LIMIT 적용
- 배치 조회 시 OFFSET 대신 커서 기반 페이지네이션

### 9.2 캐싱 전략

**Redis 캐싱:**
```typescript
// Geo-fence 캐싱
const cacheKey = `geofences:${patientId}`;
const cached = await redis.get(cacheKey);
if (cached) {
  return JSON.parse(cached);
}

// 데이터베이스 조회
const geoFences = await findActiveGeoFencesByPatientId(patientId);

// 캐싱 (TTL: 5분)
await redis.setex(cacheKey, 300, JSON.stringify(geoFences));
```

**AI 예측 캐싱:**
```typescript
// 최근 1분 내 동일 환자 예측 결과 재사용
const cacheKey = `ai:prediction:${patientId}:${Math.floor(Date.now() / 60000)}`;
const cached = await redis.get(cacheKey);
if (cached && cached.riskScore < 0.6) {
  return JSON.parse(cached);
}
```

### 9.3 병렬 처리 최적화

**Promise.all 사용:**
```typescript
// Geo-fencing과 AI 예측을 병렬 처리
const [geofenceResult, aiResult] = await Promise.allSettled([
  triggerGeofenceCheck(locationLog),
  predictRiskScore({ patientId, currentLocation: locationLog }),
]);

// 각 결과를 독립적으로 처리
if (geofenceResult.status === 'fulfilled') {
  // Geo-fencing 결과 처리
}
if (aiResult.status === 'fulfilled') {
  // AI 예측 결과 처리
}
```

---

## 10. 에러 처리 및 복구

### 10.1 에러 처리 전략

**위치 데이터 저장 실패:**
- 재시도: 3회 (지수 백오프)
- 실패 시: 에러 로깅 및 관리자 알림
- 사용자 응답: 500 에러 반환

**Geo-fencing 체크 실패:**
- 재시도: 없음 (즉시 실패)
- 실패 시: 에러 로깅 및 관리자 알림
- 위치 데이터 저장은 성공으로 처리

**AI 예측 실패:**
- 재시도: 1회 (3초 후)
- 실패 시: 기본 위험 점수(0.0) 반환
- 에러 로깅 및 모니터링

### 10.2 복구 전략

**이벤트 손실 방지:**
- Redis Pub/Sub 사용 시 영속성 보장
- 실패한 이벤트는 DLQ(Dead Letter Queue)에 저장
- 주기적으로 DLQ 재처리

**데이터 일관성:**
- 트랜잭션 사용 (위치 데이터 저장)
- 이벤트 발행은 트랜잭션 외부에서 수행
- 최종 일관성 보장

### 10.3 모니터링 및 알림

**모니터링 지표:**
- 위치 데이터 수신 속도
- Geo-fencing 처리 시간
- AI 예측 처리 시간
- 에러 발생률
- 알림 전송 성공률

**알림:**
- 시스템 에러: 관리자에게 즉시 알림
- 성능 저하: 임계값 초과 시 알림
- 이벤트 손실: DLQ 크기 모니터링

---

## 11. 배포 전략

### 11.1 단계별 배포

**Step 1: 이벤트 버스 배포**
- In-Memory 버전으로 시작
- 프로덕션 전환 시 Redis Pub/Sub로 전환

**Step 2: Geo-fencing 워커 배포**
- 기존 위치 데이터 수신 API와 함께 배포
- 점진적으로 트래픽 증가

**Step 3: AI 예측 워커 배포**
- 별도 서비스로 배포 (FastAPI)
- 점진적으로 트래픽 증가

### 11.2 롤백 계획

**각 단계별 롤백:**
- 이벤트 발행 실패 시: 기존 동작 유지 (이벤트 없이)
- Geo-fencing 워커 실패 시: 워커 비활성화, 위치 데이터 저장은 계속
- AI 예측 워커 실패 시: 워커 비활성화, 기본 위험 점수 반환

---

## 12. 참고 자료

### 12.1 관련 문서
- [기기 등록 가이드](./ss_smarttag.md)
- [기기 연동 현황](./DEVICE_INTEGRATION_STATUS.md)
- [Geo-fencing 경보 시스템](./GEOFENCING_ALERT_DESIGN.md)
- [AI 배회 패턴 분석 시스템](./AI_WANDERING_PATTERN_DESIGN.md)

### 12.2 기술 문서
- [Event-Driven Architecture](https://martinfowler.com/articles/201701-event-driven.html)
- [Redis Pub/Sub](https://redis.io/docs/manual/pubsub/)
- [Worker Pattern](https://www.enterpriseintegrationpatterns.com/patterns/messaging/CompetingConsumers.html)

---

---

## 13. 부록

### 13.1 CareLink 플랫폼 모듈 간 통합 매트릭스

| 모듈 | 위치 데이터 (F2) | Geo-fencing (F4) | AI 예측 (F3) | 긴급 신고 (F5) | 수색 경로 (F6) | 대시보드 (F7) |
|------|-----------------|------------------|-------------|---------------|---------------|--------------|
| **위치 데이터 (F2)** | - | ✅ 이벤트 구독 | ✅ 이벤트 구독 | ✅ 이벤트 구독 | ✅ 이벤트 구독 | ✅ 이벤트 구독 |
| **Geo-fencing (F4)** | ✅ 이벤트 발행 | - | ⚠️ 경보 우선 | ✅ 자동 트리거 | ✅ 경로 생성 | ✅ 실시간 표시 |
| **AI 예측 (F3)** | ✅ 이벤트 발행 | ⚠️ 경보 우선 | - | ✅ 자동 트리거 | ✅ 예측 활용 | ✅ 위험 점수 표시 |
| **긴급 신고 (F5)** | ✅ 위치 데이터 수신 | ✅ 이탈 감지 | ✅ 위험 점수 | - | ✅ 경로 전송 | ✅ 신고 상태 표시 |
| **수색 경로 (F6)** | ✅ 최신 위치 | ✅ 이탈 위치 | ✅ 예측 위치 | ✅ 긴급 신고 | - | ✅ 경로 시각화 |
| **대시보드 (F7)** | ✅ 실시간 업데이트 | ✅ 경보 표시 | ✅ 위험 점수 | ✅ 신고 상태 | ✅ 경로 표시 | - |

**범례:**
- ✅: 직접 통합
- ⚠️: 조건부 통합
- 📋: 계획 중

### 13.2 이벤트 타입 전체 목록

```typescript
// 위치 데이터 관련
'location.received'        // 위치 데이터 수신 완료
'location.updated'         // 위치 데이터 업데이트 (대시보드용)

// Geo-fencing 관련
'geofence.exit'           // Geo-fence 이탈 감지
'geofence.enter'          // Geo-fence 진입 감지
'geofence.created'        // Geo-fence 생성
'geofence.updated'        // Geo-fence 수정
'geofence.deleted'        // Geo-fence 삭제

// AI 예측 관련
'ai.prediction'           // AI 예측 완료
'ai.risk_high'           // 위험 점수 높음 (≥ 0.6)
'ai.risk_critical'       // 위험 점수 매우 높음 (≥ 0.8)

// 긴급 신고 관련
'emergency.triggered'     // 긴급 신고 발생
'emergency.resolved'      // 긴급 신고 해결
'emergency.escalated'     // 긴급 신고 확대

// 수색 경로 관련
'search_path.generated'   // 수색 경로 생성 완료
'search_path.updated'     // 수색 경로 업데이트

// 설정 관련
'settings.updated'        // 사용자 설정 변경
'notification.preferences.changed' // 알림 설정 변경

// 대시보드 관련
'dashboard.refresh'       // 대시보드 새로고침 요청
'dashboard.alert'         // 대시보드 알림 표시
```

### 13.3 CareLink 플랫폼 통합 체크리스트

#### Phase 1: 기본 통합
- [ ] 이벤트 버스 구현
- [ ] 위치 데이터 수신 API 이벤트 발행
- [ ] Geo-fencing 워커 구현
- [ ] AI 예측 워커 구현
- [ ] 대시보드 워커 구현

#### Phase 2: 플랫폼 통합
- [ ] 긴급 신고 시스템 연동
- [ ] 최적 수색 경로 엔진 연동
- [ ] 보호자 관리 시스템 통합
- [ ] 설정 페이지 통합
- [ ] 인증 및 권한 관리 통합

#### Phase 3: 최적화 및 확장
- [ ] Redis Pub/Sub 전환
- [ ] 캐싱 전략 구현
- [ ] 성능 모니터링
- [ ] SmartThings API 연동

---

**문서 버전:** 2.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀  
**업데이트 내용:**
- CareLink 플랫폼 전체 아키텍처 추가
- 플랫폼 모듈 간 통합 섹션 추가 (F1, F5, F6, F7, F8, F9)
- 이벤트 타입 전체 목록 추가
- 통합 체크리스트 추가

