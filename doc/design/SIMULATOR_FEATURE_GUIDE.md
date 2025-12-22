# 시뮬레이터 기능 가이드

## 개요

### 시뮬레이터란?

**GPS Tracking Simulator**는 `localhost:3010`에서 실행되는 별도의 위치 데이터 시뮬레이션 서비스입니다. 실제 GPS 디바이스 없이도 위치 추적 기능을 테스트하고 개발할 수 있도록 가상의 위치 데이터를 제공합니다.

### 목적

- **개발 및 테스트**: 실제 디바이스 없이 위치 추적 기능 테스트
- **시나리오 테스트**: 다양한 이동 패턴 및 상황 시뮬레이션
- **통합 테스트**: 전체 시스템(위치 수집 → AI 예측 → 경보) 테스트
- **디버깅**: 예측 가능한 위치 데이터로 문제 재현

---

## 시뮬레이터와 실제 디바이스의 구분

### 핵심 구분 요소

| 구분 | 시뮬레이터 | 실제 디바이스 (Smart Tag2, Traccar) |
|------|-----------|-------------------------------------|
| **데이터 소스** | `localhost:3010` (별도 서비스) | 실제 GPS 디바이스 |
| **위치 서비스 제공자** | `locationServiceProvider = 'simulator'` | `'smarttag'` 또는 `'traccar'` |
| **데이터 플래그** | `isSimulation = true` | `isSimulation = false` (또는 없음) |
| **데이터 수집 방식** | 폴링 (location-collector) | 웹훅 또는 API 호출 |
| **서비스 URL** | `http://localhost:3010` | SmartThings API 또는 Traccar 서버 |

### 데이터베이스 구분

```sql
-- 시뮬레이션 데이터
SELECT * FROM location_logs WHERE is_simulation = TRUE;

-- 실제 데이터
SELECT * FROM location_logs WHERE is_simulation = FALSE;

-- 시뮬레이터 디바이스
SELECT * FROM devices WHERE location_service_provider = 'simulator';
```

---

## 시뮬레이터 데이터 흐름

### 전체 데이터 흐름

```
┌─────────────────────────────────────────────────────────────┐
│ GPS Tracking Simulator (별도 서비스)                       │
│ 실행 위치: localhost:3010                                   │
│ API: GET /api/simulation/position                           │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ location-collector.ts (CareLink 서버 내부)                 │
│ - 폴링 주기: 5초 (기본값)                                   │
│ - 함수: fetchSimulatorPosition()                            │
│ - 함수: collectLocationForDevice()                           │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ /api/location/receive (POST)                                │
│ - 헤더: X-Location-Service-Provider: simulator              │
│ - 데이터 파싱                                                │
│ - 이벤트 브로드캐스트 (항상)                                │
│ - 저장 모드 확인 후 조건부 DB 저장                           │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 데이터베이스 (조건부)                                        │
│ - location_logs 테이블                                      │
│ - is_simulation = TRUE                                      │
└─────────────────────────────────────────────────────────────┘
```

### 상세 단계

#### 1. 시뮬레이터 서비스 (localhost:3010)

**역할:**
- 가상의 위치 데이터 생성
- 시뮬레이션 경로 재생
- 위치 데이터 API 제공

**주요 API:**
- `GET /api/simulation/position?deviceId={deviceId}&id={simulationId}`
- `GET /api/simulation/status?id={simulationId}`

**데이터 형식:**
```json
{
  "success": true,
  "data": {
    "position": {
      "deviceId": "simulator-738327",
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": 1234567890000,
      "speed": 50.5,
      "course": 180,
      "altitude": 50,
      "accuracy": 10
    },
    "index": 45,
    "totalPoints": 120,
    "progress": 38
  }
}
```

#### 2. location-collector.ts (CareLink 서버)

**역할:**
- 시뮬레이터 API에서 위치 데이터 주기적으로 조회 (폴링)
- 조회한 데이터를 CareLink 내부 API로 전송

**주요 함수:**
- `fetchSimulatorPosition()`: 시뮬레이터 API 호출
- `collectLocationForDevice()`: 위치 데이터 수집 및 전송
- `startPollingForDevice()`: 폴링 시작
- `stopPollingForDevice()`: 폴링 중지

**폴링 설정:**
- 기본 주기: 5초
- 환경 변수: `SIMULATOR_POLLING_INTERVAL` (초 단위)
- 최대 재시도: 3회 (기본값)
- 환경 변수: `SIMULATOR_MAX_RETRIES`

#### 3. /api/location/receive (CareLink API)

**역할:**
- 모든 위치 데이터의 통합 수신점
- 데이터 파싱 및 검증
- 실시간 이벤트 브로드캐스트
- 저장 모드 확인 후 조건부 DB 저장

**시뮬레이터 데이터 처리:**
1. `X-Location-Service-Provider: simulator` 헤더 확인
2. SimulatorAdapter를 사용하여 데이터 파싱
3. `isSimulation = true` 플래그 설정
4. 이벤트 브로드캐스트 (항상)
5. 환자의 `locationSaveMode` 확인
6. `'save'` 모드면 DB 저장, `'realtime'` 모드면 저장 안 함

---

## 시뮬레이터 전용 기능

### 1. 폴링 기반 데이터 수집

**특징:**
- CareLink 서버가 주기적으로 시뮬레이터 API를 호출
- 실제 디바이스는 웹훅을 통해 데이터를 전송 (푸시 방식)

**설정:**
```env
SIMULATOR_API_URL=http://localhost:3010
SIMULATOR_POLLING_INTERVAL=5  # 초 단위
SIMULATOR_MAX_RETRIES=3
```

### 2. 시뮬레이션 ID 관리

**개념:**
- 하나의 시뮬레이터 서비스에서 여러 시뮬레이션을 동시에 실행 가능
- 각 시뮬레이션은 고유한 `simulationId`를 가짐
- 디바이스별로 `simulationId` 설정 가능

**디바이스 설정:**
```typescript
{
  deviceId: "simulator-738327",
  locationServiceProvider: "simulator",
  simulatorConfig: {
    simulationId: "default",  // 시뮬레이션 ID
    autoStart: true,          // 자동 폴링 시작 여부
    pollingInterval: 5        // 폴링 주기 (초)
  }
}
```

### 3. 자동 폴링 시작

**서버 시작 시:**
- `instrumentation.ts`가 자동으로 `startPollingForAllDevices()` 호출
- 활성화된 시뮬레이터 디바이스의 폴링 자동 시작

**디바이스 등록 시:**
- `autoStart !== false`이면 자동으로 폴링 시작

### 4. 폴링 상태 관리

**상태 정보:**
- `isActive`: 폴링 활성 여부
- `lastPollTime`: 마지막 폴링 시간
- `errorCount`: 에러 발생 횟수
- `lastError`: 마지막 에러 메시지

**API:**
- `GET /api/simulator/status?deviceId={deviceId}`: 폴링 상태 조회
- `POST /api/simulator/start`: 수동 폴링 시작
- `POST /api/simulator/stop`: 폴링 중지

---

## 다른 위치 서비스와의 구분

### 위치 서비스 제공자 비교

| 서비스 | 데이터 소스 | 수집 방식 | isSimulation | locationServiceProvider |
|--------|------------|----------|--------------|------------------------|
| **Simulator** | localhost:3010 | 폴링 (Pull) | `true` | `'simulator'` |
| **Smart Tag2** | SmartThings API | 웹훅 (Push) | `false` | `'smarttag'` |
| **Traccar** | Traccar 서버 | 웹훅 (Push) | `false` | `'traccar'` |

### 데이터 수집 방식 차이

#### 시뮬레이터 (Pull 방식)
```
CareLink 서버 → 시뮬레이터 API 호출 → 데이터 수신
(주기적 폴링)
```

#### 실제 디바이스 (Push 방식)
```
실제 디바이스 → 웹훅 → CareLink API
(이벤트 기반)
```

### API 경로 차이

#### 시뮬레이터
- **수집**: `location-collector.ts`가 직접 시뮬레이터 API 호출
- **전송**: `/api/location/receive` (내부 호출)
- **헤더**: `X-Location-Service-Provider: simulator`

#### 실제 디바이스
- **수집**: 웹훅을 통해 `/api/location/receive` 직접 호출
- **전송**: `/api/location/receive` (외부 호출)
- **헤더**: `X-Location-Service-Provider: smarttag` 또는 `traccar`

---

## 설정 및 사용 방법

### 1. 시뮬레이터 서비스 실행

**요구사항:**
- 별도의 시뮬레이터 서버가 `localhost:3010`에서 실행 중이어야 함
- 시뮬레이터 API가 정상적으로 응답해야 함

**확인 방법:**
```bash
# PowerShell
Invoke-RestMethod -Uri "http://localhost:3010/api/simulation/status?id=default"

# CMD
curl http://localhost:3010/api/simulation/status?id=default
```

### 2. 환경 변수 설정

**필수:**
```env
SIMULATOR_API_URL=http://localhost:3010
```

**선택:**
```env
SIMULATOR_POLLING_INTERVAL=5      # 폴링 주기 (초)
SIMULATOR_MAX_RETRIES=3          # 최대 재시도 횟수
SIMULATOR_RETRY_DELAY=1000       # 재시도 지연 (밀리초)
CARE_LINK_API_URL=http://localhost:3000  # 내부 API URL
```

### 3. 디바이스 등록

**시뮬레이터 디바이스 등록:**
```typescript
{
  deviceId: "simulator-738327",
  patientId: "patient-id",
  locationServiceProvider: "simulator",  // 중요!
  simulatorConfig: {
    simulationId: "default",
    autoStart: true,
    pollingInterval: 5
  },
  isActive: true
}
```

### 4. 폴링 시작

**자동 시작:**
- 서버 시작 시 자동으로 시작 (instrumentation.ts)
- 디바이스 등록 시 `autoStart !== false`이면 자동 시작

**수동 시작:**
```bash
# API 호출
POST /api/simulator/start
{
  "deviceId": "simulator-738327"
}
```

---

## 데이터 표시 및 필터링

### UI에서의 구분

#### tracking-map 페이지

**데이터 소스 탭:**
- **실제 데이터**: `isSimulation = false`만 표시
- **시뮬레이션 데이터**: `isSimulation = true`만 표시
- **전체**: 모든 데이터 표시

**API 호출:**
```
GET /api/location/device/{deviceId}?dataSource=simulation
GET /api/location/device/{deviceId}?dataSource=real
GET /api/location/device/{deviceId}?dataSource=all
```

#### enhanced-patient-detail 페이지

**위치 모드:**
- **저장 모드**: DB에서 데이터 조회 (시뮬레이션/실제 구분 가능)
- **실시간 모드**: SSE 스트림에서 데이터 수신 (모든 데이터 수신)

### 데이터베이스 뷰

**시뮬레이션 데이터 전용 뷰:**
```sql
SELECT * FROM location_logs_simulation;
```

**실제 데이터 전용 뷰:**
```sql
SELECT * FROM location_logs_real;
```

---

## 혼선 방지를 위한 명확한 구분

### 1. 코드 레벨 구분

**locationServiceProvider 확인:**
```typescript
if (device.locationServiceProvider === 'simulator') {
  // 시뮬레이터 전용 로직
  // - 폴링 시작
  // - 시뮬레이터 API 호출
}
```

**isSimulation 플래그 확인:**
```typescript
if (location.isSimulation) {
  // 시뮬레이션 데이터 처리
  // - UI에 "시뮬레이션" 표시
  // - 통계에서 별도 집계
}
```

### 2. API 레벨 구분

**헤더로 구분:**
```typescript
// 시뮬레이터 데이터
headers: {
  'X-Location-Service-Provider': 'simulator'
}

// 실제 디바이스 데이터
headers: {
  'X-Location-Service-Provider': 'smarttag'  // 또는 'traccar'
}
```

**데이터 소스 파라미터:**
```typescript
// 시뮬레이션 데이터만 조회
GET /api/location/device/{deviceId}?dataSource=simulation

// 실제 데이터만 조회
GET /api/location/device/{deviceId}?dataSource=real
```

### 3. 데이터베이스 레벨 구분

**인덱스:**
```sql
-- 시뮬레이션 데이터 전용 인덱스
CREATE INDEX idx_location_logs_simulation_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = TRUE;

-- 실제 데이터 전용 인덱스
CREATE INDEX idx_location_logs_real_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = FALSE;
```

**뷰:**
```sql
-- 시뮬레이션 데이터 뷰
CREATE VIEW location_logs_simulation AS
SELECT * FROM location_logs WHERE is_simulation = TRUE;

-- 실제 데이터 뷰
CREATE VIEW location_logs_real AS
SELECT * FROM location_logs WHERE is_simulation = FALSE;
```

---

## 주요 파일 및 위치

### 시뮬레이터 관련 파일

**데이터 수집:**
- `src/lib/simulator/location-collector.ts`: 폴링 및 데이터 수집
- `src/lib/simulator/types.ts`: 타입 정의

**데이터 처리:**
- `src/lib/location/services/adapters/simulator-adapter.ts`: 데이터 파싱 어댑터
- `src/app/api/location/receive/route.ts`: 통합 수신 API

**상태 관리:**
- `src/app/api/simulator/status/route.ts`: 폴링 상태 조회
- `src/app/api/simulator/start/route.ts`: 폴링 시작
- `src/app/api/simulator/stop/route.ts`: 폴링 중지

**초기화:**
- `src/instrumentation.ts`: 서버 시작 시 자동 폴링 시작

**UI:**
- `src/app/tracking-map/page.tsx`: 시뮬레이션 트래킹 맵
- `src/components/caregiver/enhanced-patient-detail.tsx`: 환자 상세 (위치 표시)

---

## 주의사항

### 1. 시뮬레이터 서비스 의존성

**중요:**
- 시뮬레이터 서비스(`localhost:3010`)가 실행 중이어야 함
- 시뮬레이터 서비스가 중지되면 폴링 실패
- 최대 재시도 횟수 초과 시 폴링 자동 중지

**해결 방법:**
- 시뮬레이터 서비스 상태 모니터링
- 폴링 상태 API로 확인
- 에러 로그 확인

### 2. 데이터 저장 모드

**실시간 모드 (`locationSaveMode = 'realtime'`):**
- 시뮬레이터 데이터도 DB에 저장되지 않음
- 이벤트 브로드캐스트만 발생
- tracking-map에서 조회 불가 (DB 조회이므로)

**저장 모드 (`locationSaveMode = 'save'`):**
- 시뮬레이터 데이터도 DB에 저장됨
- `isSimulation = true`로 저장
- tracking-map에서 조회 가능

### 3. 폴링 오버헤드

**고려사항:**
- 폴링 주기가 짧을수록 서버 부하 증가
- 여러 디바이스 동시 폴링 시 부하 증가
- 적절한 폴링 주기 설정 필요 (기본값: 5초)

### 4. 시뮬레이션 데이터와 실제 데이터 혼용

**주의:**
- 같은 환자에게 시뮬레이터 디바이스와 실제 디바이스를 동시에 등록 가능
- UI에서 데이터 소스 탭으로 구분하여 표시
- 통계에서 시뮬레이션/실제 데이터 별도 집계

---

## 요약

### 시뮬레이터의 핵심 특징

1. **별도 서비스**: `localhost:3010`에서 실행되는 독립적인 서비스
2. **폴링 방식**: CareLink 서버가 주기적으로 데이터를 가져옴
3. **명확한 구분**: `locationServiceProvider = 'simulator'`, `isSimulation = true`
4. **테스트 목적**: 개발 및 테스트 환경에서 사용

### 다른 위치 서비스와의 차이

| 항목 | 시뮬레이터 | 실제 디바이스 |
|------|-----------|--------------|
| 데이터 소스 | localhost:3010 | 실제 GPS 디바이스 |
| 수집 방식 | 폴링 (Pull) | 웹훅 (Push) |
| isSimulation | `true` | `false` |
| 목적 | 테스트/개발 | 실제 사용 |

### 데이터 흐름 요약

```
시뮬레이터 (localhost:3010)
    ↓ (폴링)
location-collector.ts
    ↓ (내부 API 호출)
/api/location/receive
    ↓ (조건부)
데이터베이스 (isSimulation = true)
```

---

## 참고 문서

### 주요 문서
- [시뮬레이터 트래킹 맵 문제 해결 가이드](../troubleshooting/SIMULATOR_TRACKING_MAP_ISSUE.md)
- [위치 서비스 설정 가이드](../setup/LOCATION_SERVICE_CONFIG.md)
- [Simulator API 문서](./Simulator_API.md)

### 설계 문서 (참고용)
- [시뮬레이터 통합 검토 문서](./SIMULATOR_INTEGRATION_REVIEW.md) - 초기 설계 및 검토 문서

