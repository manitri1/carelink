# 시뮬레이터 데이터 수집 통합 방안

## 개요

현재 시뮬레이터(`localhost:3010`)는 `location-collector.ts`에서 폴링 방식으로 데이터를 수집하고 있습니다. 이 문서는 시뮬레이터 데이터 수집을 다른 디바이스(Smart Tag2, Traccar)와 동일한 경로로 통합하는 방안을 검토하고, 데이터 처리 과정을 단계별로 설명합니다.

---

## 현재 구조 분석

### 현재 시뮬레이터 데이터 수집 방식

```
┌─────────────────────────────────────────────────────────────┐
│ GPS Tracking Simulator (localhost:3010)                     │
│ - 별도 서비스로 실행                                          │
│ - API: GET /api/simulation/position                          │
└─────────────────────────────────────────────────────────────┘
                        ↓ (폴링)
┌─────────────────────────────────────────────────────────────┐
│ location-collector.ts (CareLink 서버 내부)                 │
│ - 주기: 5초 ~ 30초 (설정 가능)                               │
│ - 함수: fetchSimulatorPosition()                            │
│ - 함수: collectLocationForDevice()                           │
└─────────────────────────────────────────────────────────────┘
                        ↓ (POST)
┌─────────────────────────────────────────────────────────────┐
│ /api/location/receive                                        │
│ - 헤더: X-Location-Service-Provider: simulator              │
│ - 통합 처리 파이프라인                                        │
└─────────────────────────────────────────────────────────────┘
```

### 다른 디바이스 데이터 수집 방식

#### Smart Tag2
```
┌─────────────────────────────────────────────────────────────┐
│ SmartThings API (외부 서비스)                               │
│ - 웹훅 또는 API 호출                                          │
└─────────────────────────────────────────────────────────────┘
                        ↓ (POST)
┌─────────────────────────────────────────────────────────────┐
│ /api/location/receive                                        │
│ - 헤더: X-Location-Service-Provider: smarttag                │
│ - 통합 처리 파이프라인                                        │
└─────────────────────────────────────────────────────────────┘
```

#### Traccar
```
┌─────────────────────────────────────────────────────────────┐
│ Traccar 서버 (외부 서비스)                                   │
│ - 웹훅 또는 API 호출                                          │
└─────────────────────────────────────────────────────────────┘
                        ↓ (POST)
┌─────────────────────────────────────────────────────────────┐
│ /api/location/receive                                        │
│ - 헤더: X-Location-Service-Provider: traccar                 │
│ - 통합 처리 파이프라인                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## 통합 방안 검토

### 방안 1: 시뮬레이터 서비스에서 직접 전송 (권장)

**개요:**
- 시뮬레이터 서비스(`localhost:3010`)가 주기적으로 CareLink의 `/api/location/receive` API를 직접 호출
- `location-collector.ts`의 폴링 로직 제거
- 다른 디바이스와 동일한 방식으로 데이터 수집

**장점:**
- 모든 디바이스가 동일한 경로로 데이터 수집
- CareLink 서버의 폴링 부하 제거
- 시뮬레이터 서비스가 데이터 전송 주기 제어 가능
- 확장성 향상 (새로운 디바이스 추가 시 동일한 패턴)

**단점:**
- 시뮬레이터 서비스 코드 수정 필요
- 시뮬레이터 서비스가 CareLink API URL을 알아야 함

**구현 예시:**
```typescript
// 시뮬레이터 서비스 내부 (localhost:3010)
setInterval(async () => {
  const position = getCurrentPosition();
  await fetch('http://localhost:3000/api/location/receive', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Location-Service-Provider': 'simulator',
    },
    body: JSON.stringify({
      deviceId: position.deviceId,
      position: {
        latitude: position.latitude,
        longitude: position.longitude,
        timestamp: position.timestamp,
      },
      simulationId: position.simulationId,
    }),
  });
}, 5000); // 5초마다 전송
```

---

### 방안 2: location-collector를 범용 수집기로 확장

**개요:**
- `location-collector.ts`를 범용 위치 데이터 수집기로 확장
- 시뮬레이터뿐만 아니라 다른 디바이스도 폴링 방식으로 수집 가능
- 각 디바이스별 수집 전략을 플러그인 방식으로 구현

**장점:**
- 기존 코드 구조 유지
- 다양한 수집 전략 지원 가능

**단점:**
- 폴링 방식은 실시간성이 떨어짐
- 서버 부하 증가
- 다른 디바이스는 이미 웹훅 방식 사용 중

---

### 방안 3: 하이브리드 방식 (현재 구조 유지)

**개요:**
- 시뮬레이터는 폴링 방식 유지
- 다른 디바이스는 웹훅 방식 유지
- 모든 데이터는 `/api/location/receive`로 통합 처리

**장점:**
- 기존 구조 유지
- 각 디바이스의 특성에 맞는 수집 방식 사용

**단점:**
- 디바이스별로 다른 수집 방식으로 인한 복잡성
- 시뮬레이터만 폴링 방식 사용으로 일관성 부족

---

## 권장 방안: 방안 1 (시뮬레이터 서비스에서 직접 전송)

### 이유
1. **일관성**: 모든 디바이스가 동일한 경로로 데이터 수집
2. **확장성**: 새로운 디바이스 추가 시 동일한 패턴 적용
3. **성능**: CareLink 서버의 폴링 부하 제거
4. **유연성**: 시뮬레이터 서비스가 전송 주기 제어 가능

---

## 데이터 처리 과정 (단계별)

### 전체 흐름도

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 데이터 수신                                               │
│    POST /api/location/receive                               │
│    입력: 원시 위치 데이터 (JSON)                             │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. 서비스 제공자 감지/확인                                    │
│    - 헤더: X-Location-Service-Provider                       │
│    - 자동 감지: 데이터 형식 분석                              │
│    출력: LocationServiceProvider ('simulator' | 'smarttag' | 'traccar')
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. 어댑터 선택 및 데이터 파싱                                  │
│    LocationProcessor.parseLocationDataOnly()                 │
│    - SimulatorAdapter.parseLocationData()                    │
│    입력: 원시 데이터 (any)                                    │
│    출력: LocationLog (파싱된 위치 데이터)                     │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. 디바이스 조회 및 환자 ID 확인                              │
│    findDeviceByDeviceId()                                   │
│    입력: deviceId (string)                                   │
│    출력: Device (deviceId, patientId, ...)                  │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. 실시간 이벤트 브로드캐스트 (항상)                          │
│    locationEventEmitter.emitLocation()                      │
│    입력: patientId, LocationLog                              │
│    출력: SSE 스트림으로 클라이언트에 전송                     │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. 저장 모드 확인                                             │
│    findPatientById() → locationSaveMode                    │
│    입력: patientId                                           │
│    출력: 'save' | 'realtime'                                │
└─────────────────────────────────────────────────────────────┘
                        ↓
        ┌───────────┴───────────┐
        │                       │
        ↓                       ↓
┌───────────────┐      ┌───────────────┐
│ 저장 모드     │      │ 실시간 모드   │
│ (save)        │      │ (realtime)    │
└───────────────┘      └───────────────┘
        │                       │
        │                       └─→ 처리 완료 (DB 저장 안 함)
        ↓
┌─────────────────────────────────────────────────────────────┐
│ 7. DB 저장 처리                                              │
│    LocationProcessor.processLocationData()                  │
│    - 데이터 정규화 및 검증                                    │
│    - 데이터 암호화 (선택)                                     │
│    - saveLocationData() → Supabase INSERT                   │
│    입력: 원시 데이터, LocationServiceProvider                │
│    출력: LocationProcessResult (locationLogId)               │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. 디바이스 정보 업데이트                                    │
│    updateDevice()                                            │
│    입력: deviceId, 업데이트할 정보                            │
│    출력: 업데이트된 Device                                    │
└─────────────────────────────────────────────────────────────┘
                        ↓
┌─────────────────────────────────────────────────────────────┐
│ 9. 처리 이력 저장                                            │
│    processingHistoryStore.addHistory()                      │
│    입력: deviceId, ProcessingHistoryItem                      │
│    출력: 이벤트 발생 (SSE 스트림으로 전송)                    │
└─────────────────────────────────────────────────────────────┘
```

---

## 모듈별 상세 설명

### 1. API 라우트: `/api/location/receive`

**파일:** `carelink/src/app/api/location/receive/route.ts`

**역할:**
- 모든 위치 데이터의 통합 수신 엔드포인트
- 서비스 제공자별로 다른 어댑터 사용
- 실시간/저장 모드에 따른 조건부 처리

**입력:**
```typescript
// HTTP Request
{
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-Location-Service-Provider': 'simulator' | 'smarttag' | 'traccar' (선택)
  },
  body: {
    // 서비스 제공자별로 다른 형식
    // Simulator 예시:
    {
      deviceId: "simulator-738327",
      position: {
        latitude: 37.5665,
        longitude: 126.9780,
        timestamp: 1234567890000,
      },
      simulationId: "default",
    }
  }
}
```

**출력:**
```typescript
// HTTP Response
{
  status: 201,
  body: {
    success: true,
    saveMode: 'save' | 'realtime',
    broadcasted: true,
    saved: boolean,
    locationLogId?: string, // 저장 모드일 때만
    serviceName: string,
  }
}
```

**주요 함수:**
- `POST(request: NextRequest)`: 메인 핸들러
- 단계별 로깅: `LocationLogger` 사용

---

### 2. LocationProcessor

**파일:** `carelink/src/lib/location/services/location-processor.ts`

**역할:**
- 서비스 제공자별 어댑터 관리
- 위치 데이터 파싱 및 검증
- DB 저장 처리

**주요 메서드:**

#### `parseLocationDataOnly()`
**입력:**
```typescript
{
  rawData: any, // 원시 위치 데이터
  serviceProvider?: LocationServiceProvider, // 'simulator' | 'smarttag' | 'traccar'
  logger?: LocationLogger, // 선택사항
}
```

**출력:**
```typescript
{
  location: LocationLog, // 파싱된 위치 데이터
  deviceId: string, // 디바이스 ID
} | null // 파싱 실패 시
```

**처리 과정:**
1. 서비스 제공자 감지 (헤더 또는 자동 감지)
2. 해당 어댑터 선택
3. `adapter.extractDeviceId()`: 디바이스 ID 추출
4. `adapter.parseLocationData()`: 위치 데이터 파싱
5. `adapter.validateLocationData()`: 데이터 검증
6. `adapter.extractBatteryLevel()`: 배터리 레벨 추출
7. `adapter.extractSignalStrength()`: 신호 강도 추출
8. `adapter.extractIsSimulation()`: 시뮬레이션 여부 추출
9. `LocationLog` 형식으로 변환

#### `processLocationData()`
**입력:**
```typescript
{
  rawData: any, // 원시 위치 데이터
  serviceProvider?: LocationServiceProvider,
  logger?: LocationLogger,
}
```

**출력:**
```typescript
{
  success: boolean,
  locationLogId?: string, // 성공 시
  serviceName: string,
  error?: string, // 실패 시
}
```

**처리 과정:**
1. `parseLocationDataOnly()`와 동일한 파싱 과정
2. `SmartTagData` 형식으로 변환
3. `saveLocationData()` 호출하여 DB 저장
4. 결과 반환

---

### 3. 어댑터 (Adapter)

**역할:**
- 서비스 제공자별 데이터 형식 변환
- 각 서비스의 고유한 데이터 구조를 표준 형식으로 변환

**인터페이스:** `ILocationService`

**주요 메서드:**

#### `parseLocationData(rawData: any): LocationData`
**입력:** 서비스 제공자별 원시 데이터 형식
**출력:** 표준화된 `LocationData` 형식

**예시 (SimulatorAdapter):**
```typescript
// 입력 (Simulator 형식)
{
  deviceId: "simulator-738327",
  position: {
    latitude: 37.5665,
    longitude: 126.9780,
    timestamp: 1234567890000,
  },
  simulationId: "default",
}

// 출력 (표준 형식)
{
  latitude: 37.5665,
  longitude: 126.9780,
  altitude: undefined,
  accuracy: undefined,
  timestamp: Date, // 변환됨
  speed: undefined,
  heading: undefined,
}
```

#### `extractDeviceId(rawData: any): string`
**입력:** 원시 데이터
**출력:** 디바이스 ID (string)

#### `validateLocationData(locationData: LocationData): boolean`
**입력:** 파싱된 위치 데이터
**출력:** 유효성 검증 결과 (boolean)

#### `extractBatteryLevel(rawData: any): number | undefined`
**입력:** 원시 데이터
**출력:** 배터리 레벨 (0-100) 또는 undefined

#### `extractSignalStrength(rawData: any): number | undefined`
**입력:** 원시 데이터
**출력:** 신호 강도 또는 undefined

#### `extractIsSimulation(rawData: any): boolean`
**입력:** 원시 데이터
**출력:** 시뮬레이션 여부 (boolean)

**구현된 어댑터:**
- `SimulatorAdapter`: `carelink/src/lib/location/services/adapters/simulator-adapter.ts`
- `SmartTagAdapter`: `carelink/src/lib/location/services/adapters/smarttag-adapter.ts`
- `TraccarAdapter`: `carelink/src/lib/location/services/adapters/traccar-adapter.ts`

---

### 4. 데이터베이스 모듈

**파일:** `carelink/src/lib/location/db-supabase.ts`

**주요 함수:**

#### `findDeviceByDeviceId(deviceId: string): Promise<Device | null>`
**입력:** `deviceId` (string)
**출력:** `Device` 객체 또는 `null`

**용도:** 디바이스 조회 및 환자 ID 확인

#### `findPatientById(patientId: string): Promise<Patient | null>`
**입력:** `patientId` (string)
**출력:** `Patient` 객체 또는 `null`

**용도:** 환자의 저장 모드 확인 (`locationSaveMode`)

#### `saveLocationData(data: SmartTagData, logger?: LocationLogger): Promise<LocationLog>`
**입력:**
```typescript
{
  deviceId: string,
  location: LocationData,
  batteryLevel?: number,
  signalStrength?: number,
  isSimulation?: boolean,
}
```

**출력:** `LocationLog` (DB에 저장된 데이터, ID 포함)

**처리 과정:**
1. 데이터 정규화 (`normalizeLocationData()`)
2. 데이터 필터링 (`filterLocationData()`)
3. 데이터 검증 (`validateLocationData()`)
4. 데이터 암호화 (선택, `encryptLocationData()`)
5. Supabase INSERT
6. 저장된 데이터 반환

#### `updateDevice(deviceId: string, updates: Partial<Device>): Promise<Device | null>`
**입력:** `deviceId`, 업데이트할 필드들
**출력:** 업데이트된 `Device` 또는 `null`

**용도:** 디바이스 정보 업데이트 (배터리 레벨, 마지막 위치 등)

---

### 5. 이벤트 브로드캐스팅

**파일:** `carelink/src/lib/location/events/location-event-emitter.ts`

**역할:**
- 위치 데이터를 실시간으로 클라이언트에 전송
- Server-Sent Events (SSE) 스트림과 연동

**주요 메서드:**

#### `emitLocation(patientId: string, location: LocationLog): void`
**입력:**
- `patientId`: 환자 ID
- `location`: 위치 데이터

**출력:** 없음 (이벤트 발생)

**동작:**
- `patient:${patientId}` 이벤트 발생
- SSE 스트림 구독자에게 전송

---

### 6. 처리 이력 저장소

**파일:** `carelink/src/lib/location/utils/processing-history-store.ts`

**역할:**
- 위치 데이터 처리 과정을 메모리에 저장
- 실시간 모니터링을 위한 이력 관리

**주요 메서드:**

#### `addHistory(deviceId: string, item: ProcessingHistoryItem): void`
**입력:**
```typescript
{
  id: string,
  requestId: string,
  deviceId: string,
  patientId?: string,
  timestamp: Date,
  location?: {
    latitude: number,
    longitude: number,
    accuracy?: number,
    speed?: number,
    altitude?: number,
    timestamp: Date,
  },
  steps: Array<{
    step: string,
    status: 'pending' | 'processing' | 'completed' | 'error',
    duration?: number,
    error?: string,
  }>,
  result: {
    broadcasted: boolean,
    saved: boolean,
    locationLogId?: string,
    error?: string,
  },
  totalDuration?: number,
}
```

**출력:** 없음 (이벤트 발생: `device:${deviceId}`)

**동작:**
- 처리 이력을 메모리에 저장
- 최대 100개까지 유지 (디바이스당)
- 이벤트 발생하여 SSE 스트림으로 전송

---

## 데이터 형식 예시

### 시뮬레이터 입력 데이터

```json
{
  "deviceId": "simulator-738327",
  "position": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": 1234567890000,
    "accuracy": 10.5,
    "speed": 5.2,
    "altitude": 50.0,
  },
  "simulationId": "default",
  "batteryLevel": 85,
}
```

### Smart Tag2 입력 데이터

```json
{
  "deviceId": "smarttag-12345",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2024-01-15T10:30:00Z",
    "accuracy": 10.5,
    "speed": 5.2,
    "altitude": 50.0,
  },
  "batteryLevel": 85,
  "signalStrength": -70,
}
```

### Traccar 입력 데이터

```json
{
  "deviceId": "traccar-67890",
  "latitude": 37.5665,
  "longitude": 126.9780,
  "fixTime": "2024-01-15T10:30:00Z",
  "accuracy": 10.5,
  "speed": 5.2,
  "altitude": 50.0,
}
```

### 표준화된 LocationLog 출력

```typescript
{
  id: string, // UUID
  patientId: string,
  deviceId: string,
  latitude: number,
  longitude: number,
  altitude?: number,
  accuracy?: number,
  speed?: number,
  heading?: number,
  batteryLevel?: number,
  signalStrength?: number,
  timestamp: Date,
  createdAt: Date,
  isSimulation: boolean,
}
```

---

## 통합 구현 가이드

### 1단계: 시뮬레이터 서비스 수정

시뮬레이터 서비스(`localhost:3010`)에서 주기적으로 CareLink API를 호출하도록 수정:

```typescript
// 시뮬레이터 서비스 내부
const CARE_LINK_API_URL = process.env.CARE_LINK_API_URL || 'http://localhost:3000';
const POLLING_INTERVAL = 5000; // 5초

setInterval(async () => {
  try {
    const position = getCurrentPosition();
    
    await fetch(`${CARE_LINK_API_URL}/api/location/receive`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Location-Service-Provider': 'simulator',
      },
      body: JSON.stringify({
        deviceId: position.deviceId,
        position: {
          latitude: position.latitude,
          longitude: position.longitude,
          timestamp: position.timestamp,
          accuracy: position.accuracy,
          speed: position.speed,
          altitude: position.altitude,
        },
        simulationId: position.simulationId,
        batteryLevel: position.batteryLevel,
      }),
    });
  } catch (error) {
    console.error('[Simulator] Failed to send location data:', error);
  }
}, POLLING_INTERVAL);
```

### 2단계: location-collector.ts 제거 또는 비활성화

`location-collector.ts`의 폴링 로직을 제거하거나 비활성화:

```typescript
// instrumentation.ts에서 제거
// export async function register() {
//   if (process.env.NEXT_RUNTIME === 'nodejs') {
//     const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
//     startPollingForAllDevices().catch(console.error);
//   }
// }
```

또는 환경 변수로 제어:

```typescript
// instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // 시뮬레이터가 직접 전송하는 경우 폴링 비활성화
    if (process.env.SIMULATOR_DIRECT_SEND !== 'true') {
      const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
      startPollingForAllDevices().catch(console.error);
    }
  }
}
```

---

## 요약

### 현재 구조
- 시뮬레이터: 폴링 방식 (location-collector.ts)
- 다른 디바이스: 웹훅/API 호출 방식
- 모든 데이터: `/api/location/receive`로 통합 처리

### 권장 구조
- **모든 디바이스**: 직접 `/api/location/receive` 호출
- **시뮬레이터**: 주기적으로 CareLink API 호출
- **통합 처리**: 동일한 파이프라인으로 처리

### 주요 모듈
1. **API 라우트**: `/api/location/receive` - 통합 수신 엔드포인트
2. **LocationProcessor**: 어댑터 선택 및 데이터 파싱
3. **어댑터**: 서비스 제공자별 데이터 형식 변환
4. **데이터베이스 모듈**: 디바이스/환자 조회, 데이터 저장
5. **이벤트 브로드캐스팅**: 실시간 데이터 전송
6. **처리 이력 저장소**: 모니터링을 위한 이력 관리

### 데이터 처리 단계
1. 수신 → 2. 서비스 제공자 감지 → 3. 데이터 파싱 → 4. 디바이스 조회 → 5. 이벤트 브로드캐스트 → 6. 저장 모드 확인 → 7. DB 저장 (조건부) → 8. 디바이스 업데이트 → 9. 처리 이력 저장

