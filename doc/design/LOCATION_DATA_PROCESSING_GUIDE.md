# 위치 데이터 처리 가이드

## 개요

이 문서는 위치 데이터가 수신되어 최종적으로 데이터베이스에 저장되기까지의 전체 처리 과정을 단계별로 설명합니다. 각 단계의 입출력 형식과 예시를 포함합니다.

---

## 전체 처리 흐름

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 위치 데이터 수신                                          │
│    POST /api/location/receive                               │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 2. 서비스 제공자 감지/확인                                    │
│    - 헤더 확인 또는 자동 감지                                 │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 3. 어댑터 선택 및 데이터 파싱                                  │
│    - LocationProcessor.parseLocationDataOnly()               │
│    - Adapter.parseLocationData()                             │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 4. 디바이스 조회 및 환자 ID 확인                              │
│    - findDeviceByDeviceId()                                  │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 5. 실시간 이벤트 브로드캐스트 (항상)                          │
│    - locationEventEmitter.emitLocation()                    │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 6. 저장 모드 확인                                             │
│    - findPatientById() → locationSaveMode                   │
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
│    - LocationProcessor.processLocationData()                │
│    - saveLocationData()                                      │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 8. 데이터 정규화 및 검증                                      │
│    - normalizeLocationData()                                 │
│    - filterLocationData()                                    │
│    - validateLocationData()                                  │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 9. 데이터 암호화 (선택)                                       │
│    - encryptLocationData()                                   │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 10. 데이터베이스 INSERT                                       │
│     - Supabase INSERT                                        │
└─────────────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────────────┐
│ 11. 디바이스 정보 업데이트                                    │
│     - updateDevice()                                         │
└─────────────────────────────────────────────────────────────┘
```

---

## 단계별 상세 설명

### 1단계: 위치 데이터 수신

**API 엔드포인트:** `POST /api/location/receive`

**입력 (Request):**

**헤더:**
```http
Content-Type: application/json
X-Location-Service-Provider: simulator  # 선택사항: smarttag, traccar, simulator
```

**본문 (Body):**

서비스 제공자별 형식이 다릅니다:

**Simulator 형식:**
```json
{
  "success": true,
  "data": {
    "position": {
      "deviceId": "simulator-738327",
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": 1705123456789,
      "speed": 50.5,
      "course": 180,
      "altitude": 50,
      "accuracy": 10
    },
    "index": 45,
    "totalPoints": 120,
    "progress": 38
  },
  "deviceId": "simulator-738327",
  "batteryLevel": 85
}
```

**Smart Tag 형식:**
```json
{
  "deviceId": "smarttag-001",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2024-01-15T10:30:00Z",
    "accuracy": 10,
    "speed": 5.2,
    "heading": 90
  },
  "batteryLevel": 75,
  "signalStrength": -65
}
```

**Traccar 형식:**
```json
{
  "deviceId": "traccar-001",
  "latitude": 37.5665,
  "longitude": 126.9780,
  "fixTime": "2024-01-15T10:30:00Z",
  "speed": 5.2,
  "course": 90,
  "altitude": 50,
  "accuracy": 10
}
```

**출력 (Response):**

**성공 (저장 모드):**
```json
{
  "success": true,
  "saveMode": "save",
  "broadcasted": true,
  "saved": true,
  "locationLogId": "uuid-1234-5678",
  "serviceName": "simulator"
}
```

**성공 (실시간 모드):**
```json
{
  "success": true,
  "saveMode": "realtime",
  "broadcasted": true,
  "saved": false
}
```

**에러:**
```json
{
  "error": "Device not found"
}
```

---

### 2단계: 서비스 제공자 감지/확인

**처리 로직:**
1. `X-Location-Service-Provider` 헤더 확인
2. 헤더가 없으면 데이터 형식으로 자동 감지

**자동 감지 규칙:**

**Simulator 감지:**
```typescript
if (
  (rawData.position !== undefined && rawData.position.latitude !== undefined) ||
  (rawData.simulationId !== undefined) ||
  (rawData.index !== undefined && rawData.totalPoints !== undefined)
) {
  return 'simulator';
}
```

**Traccar 감지:**
```typescript
if (
  (rawData.fixTime !== undefined || rawData.serverTime !== undefined) &&
  (rawData.deviceId !== undefined || rawData.device?.id !== undefined) &&
  rawData.latitude !== undefined &&
  rawData.longitude !== undefined
) {
  return 'traccar';
}
```

**Smart Tag 감지 (기본값):**
```typescript
if (
  (rawData.location?.latitude !== undefined && rawData.location?.longitude !== undefined) ||
  (rawData.latitude !== undefined && rawData.longitude !== undefined && rawData.deviceId)
) {
  return 'smarttag';
}
```

**출력:**
```typescript
serviceProvider: 'simulator' | 'traccar' | 'smarttag'
```

---

### 3단계: 어댑터 선택 및 데이터 파싱

**함수:** `LocationProcessor.parseLocationDataOnly()`

**입력:**
```typescript
{
  rawData: any,  // 원시 위치 데이터
  serviceProvider?: 'simulator' | 'traccar' | 'smarttag'
}
```

**처리 과정:**

1. **어댑터 선택:**
   ```typescript
   const adapter = adapters.get(serviceProvider);
   // SimulatorAdapter, TraccarAdapter, SmartTagAdapter 중 선택
   ```

2. **Device ID 추출:**
   ```typescript
   const deviceId = adapter.extractDeviceId(rawData);
   // 예: "simulator-738327"
   ```

3. **위치 데이터 파싱:**
   ```typescript
   const locationData = adapter.parseLocationData(rawData);
   // LocationData 형식으로 변환
   ```

4. **데이터 검증:**
   ```typescript
   const isValid = adapter.validateLocationData(locationData);
   // 위도/경도 범위, 필수 필드 확인
   ```

5. **추가 정보 추출:**
   ```typescript
   const batteryLevel = adapter.extractBatteryLevel(rawData) ?? 0;
   const signalStrength = adapter.extractSignalStrength(rawData);
   const isSimulation = adapter.extractIsSimulation(rawData);
   ```

**출력:**
```typescript
{
  location: LocationLog,
  deviceId: string
}
```

**LocationLog 형식:**
```typescript
{
  id: string,                    // 임시 ID: "temp-1705123456789-abc123"
  patientId: string,             // 빈 문자열 (4단계에서 채워짐)
  deviceId: string,              // "simulator-738327"
  latitude: number,              // 37.5665
  longitude: number,             // 126.9780
  altitude?: number,             // 50
  accuracy?: number,             // 10
  speed?: number,                // 50.5
  heading?: number,              // 180
  batteryLevel: number,          // 85
  signalStrength?: number,       // -65
  timestamp: Date,               // 2024-01-15T10:30:00Z
  createdAt: Date,               // 2024-01-15T10:30:01Z
  isSimulation: boolean          // true
}
```

**LocationData 형식 (중간 단계):**
```typescript
{
  latitude: number,              // 37.5665
  longitude: number,             // 126.9780
  altitude?: number,             // 50
  accuracy?: number,             // 10
  speed?: number,                // 50.5
  heading?: number,              // 180
  timestamp: Date                // 2024-01-15T10:30:00Z
}
```

---

### 4단계: 디바이스 조회 및 환자 ID 확인

**함수:** `findDeviceByDeviceId(deviceId)`

**입력:**
```typescript
deviceId: string  // "simulator-738327"
```

**출력:**
```typescript
{
  id: string,                    // 디바이스 UUID
  patientId: string,             // 환자 UUID
  deviceId: string,              // "simulator-738327"
  deviceType: 'BLE' | 'LoRa' | 'GPS',
  batteryLevel: number,
  lastSeen: Date,
  isActive: boolean,
  locationServiceProvider: 'simulator' | 'traccar' | 'smarttag',
  simulatorConfig?: {
    simulationId: string,
    autoStart: boolean,
    pollingInterval: number
  },
  createdAt: Date,
  updatedAt: Date
}
```

**처리:**
```typescript
parsedLocation.patientId = device.patientId;
```

---

### 5단계: 실시간 이벤트 브로드캐스트

**함수:** `locationEventEmitter.emitLocation(patientId, location)`

**입력:**
```typescript
{
  patientId: string,             // 환자 UUID
  location: LocationLog          // 3단계에서 생성된 LocationLog
}
```

**처리:**
```typescript
locationEventEmitter.emit(`patient:${patientId}`, location);
```

**이벤트 구독자:**
- SSE 스트림 (`/api/location/stream/[patientId]`)
- 실시간 모드 UI 컴포넌트

**출력:**
- 이벤트 발생 (구독자에게 전달)
- 로그: `[LocationEventEmitter] 위치 데이터 브로드캐스트: patientId=xxx`

---

### 6단계: 저장 모드 확인

**함수:** `findPatientById(patientId)`

**입력:**
```typescript
patientId: string  // 환자 UUID
```

**출력:**
```typescript
{
  id: string,
  userId: string,
  name: string,
  // ... 기타 환자 정보
  locationSaveMode: 'save' | 'realtime'  // 중요!
}
```

**처리:**
```typescript
const saveMode = patient?.locationSaveMode || 'save';  // 기본값: 'save'
```

**결과:**
- `saveMode === 'save'` → 7단계로 진행
- `saveMode === 'realtime'` → 처리 완료 (DB 저장 안 함)

---

### 7단계: DB 저장 처리

**함수:** `LocationProcessor.processLocationData()`

**입력:**
```typescript
{
  rawData: any,                  // 원시 위치 데이터 (1단계와 동일)
  serviceProvider?: 'simulator' | 'traccar' | 'smarttag'
}
```

**처리 과정:**

1. **어댑터 선택 및 파싱** (3단계와 유사)
2. **SmartTagData 형식으로 변환:**
   ```typescript
   const smartTagData: SmartTagData = {
     deviceId: string,
     location: LocationData,
     batteryLevel: number,
     signalStrength?: number,
     isSimulation: boolean
   };
   ```

3. **DB 저장 함수 호출:**
   ```typescript
   const locationLog = await saveLocationData(smartTagData);
   ```

**출력:**
```typescript
{
  success: true,
  locationLogId: string,         // 저장된 위치 로그 ID
  serviceName: string            // 'simulator' | 'traccar' | 'smarttag'
}
```

---

### 8단계: 데이터 정규화 및 검증

**함수:** `saveLocationData()` 내부에서 호출

#### 8-1. 데이터 정규화

**함수:** `normalizeLocationData(location)`

**입력:**
```typescript
{
  latitude: number,              // 37.5665
  longitude: number,             // 126.9780
  altitude?: number,             // 50
  accuracy?: number,             // 10
  speed?: number,                // 50.5
  heading?: number,              // 180
  timestamp: Date                // 2024-01-15T10:30:00Z
}
```

**처리:**
- 위도/경도 범위 확인 (-90~90, -180~180)
- 정확도 기본값 설정 (없으면 0)
- 속도 기본값 설정 (없으면 0)
- 방향 각도 정규화 (0~360도)
- 타임스탬프 정규화

**출력:**
```typescript
{
  latitude: number,              // 37.5665 (검증됨)
  longitude: number,             // 126.9780 (검증됨)
  altitude?: number,             // 50
  accuracy: number,              // 10 (기본값 0)
  speed: number,                 // 50.5 (기본값 0)
  heading?: number,              // 180 (0~360 정규화)
  timestamp: Date                // Date 객체
}
```

#### 8-2. 위치 데이터 필터링

**함수:** `filterLocationData(normalizedLocation, previousLocation)`

**입력:**
```typescript
{
  normalizedLocation: LocationData,  // 정규화된 위치 데이터
  previousLocation?: LocationLog     // 이전 위치 데이터 (선택)
}
```

**처리:**
- 이전 위치와의 거리 계산
- 이상치 감지 (너무 빠른 이동 등)
- 정확도 경고 (정확도가 낮은 경우)

**출력:**
```typescript
{
  isOutlier: boolean,            // 이상치 여부
  reason?: string,               // 이상치 이유
  accuracyWarning?: boolean       // 정확도 경고
}
```

**예시:**
```typescript
// 정상 케이스
{
  isOutlier: false,
  accuracyWarning: false
}

// 이상치 케이스
{
  isOutlier: true,
  reason: "이동 거리가 너무 큼 (1000m > 500m)",
  accuracyWarning: false
}

// 정확도 경고 케이스
{
  isOutlier: false,
  accuracyWarning: true  // 정확도가 100m 이상
}
```

#### 8-3. 데이터 검증

**함수:** `validateLocationData(normalizedLocation)`

**입력:**
```typescript
{
  latitude: number,
  longitude: number,
  accuracy: number,
  speed: number,
  timestamp: Date
}
```

**검증 항목:**
- 위도 범위: -90 ~ 90
- 경도 범위: -180 ~ 180
- 정확도: >= 0
- 속도: >= 0
- 타임스탬프: 유효한 Date 객체

**출력:**
```typescript
{
  isValid: boolean,
  errors: string[]               // 검증 실패 시 에러 메시지 배열
}
```

**예시:**
```typescript
// 성공
{
  isValid: true,
  errors: []
}

// 실패
{
  isValid: false,
  errors: [
    "위도가 범위를 벗어났습니다 (-90 ~ 90)",
    "경도가 범위를 벗어났습니다 (-180 ~ 180)"
  ]
}
```

---

### 9단계: 데이터 암호화 (선택)

**함수:** `encryptLocationData(locationJson)`

**입력:**
```json
{
  "latitude": 37.5665,
  "longitude": 126.9780,
  "altitude": 50,
  "accuracy": 10
}
```

**처리:**
- JSON 문자열로 변환
- 암호화 알고리즘 적용 (선택사항)

**출력:**
```typescript
encryptedLocation: string  // 암호화된 문자열
```

**참고:** 현재는 암호화가 선택사항이며, 기본적으로는 암호화하지 않습니다.

---

### 10단계: 데이터베이스 INSERT

**테이블:** `location_logs`

**입력 데이터:**
```typescript
{
  patient_id: string,            // 환자 UUID
  device_id: string,             // 디바이스 UUID (device.id)
  latitude: number,              // 37.5665
  longitude: number,             // 126.9780
  altitude?: number,             // 50
  accuracy?: number,             // 10
  speed?: number,                // 50.5
  heading?: number,              // 180
  battery_level?: number,        // 85 (정수, 반올림)
  signal_strength?: number,      // -65 (정수, 반올림)
  timestamp: string,            // ISO 8601 형식: "2024-01-15T10:30:00Z"
  is_simulation: boolean         // true
}
```

**SQL 예시:**
```sql
INSERT INTO location_logs (
  patient_id,
  device_id,
  latitude,
  longitude,
  altitude,
  accuracy,
  speed,
  heading,
  battery_level,
  signal_strength,
  timestamp,
  is_simulation
) VALUES (
  'patient-uuid-1234',
  'device-uuid-5678',
  37.5665,
  126.9780,
  50,
  10,
  50.5,
  180,
  85,
  -65,
  '2024-01-15T10:30:00Z',
  true
)
RETURNING *;
```

**출력:**
```typescript
{
  id: string,                    // 생성된 위치 로그 ID
  patient_id: string,
  device_id: string,
  latitude: number,
  longitude: number,
  altitude?: number,
  accuracy?: number,
  speed?: number,
  heading?: number,
  battery_level?: number,
  signal_strength?: number,
  timestamp: string,
  is_simulation: boolean,
  created_at: string            // 생성 시간
}
```

---

### 11단계: 디바이스 정보 업데이트

**함수:** `updateDevice(deviceId, updates)`

**입력:**
```typescript
{
  deviceId: string,              // 디바이스 UUID
  updates: {
    batteryLevel: number,        // 85
    lastSeen: Date               // 현재 시간
  }
}
```

**처리:**
- 디바이스의 배터리 레벨 업데이트
- 마지막 접속 시간 업데이트

**출력:**
```typescript
{
  id: string,
  patientId: string,
  deviceId: string,
  batteryLevel: number,          // 업데이트된 값
  lastSeen: Date,                // 업데이트된 값
  // ... 기타 필드
}
```

---

## 지도 표시 과정

위치 데이터가 처리된 후 지도에 표시되는 과정을 설명합니다. 실시간 모드와 저장 모드에 따라 다른 경로를 거칩니다.

### 전체 지도 표시 흐름

```
┌─────────────────────────────────────────────────────────────┐
│ 위치 데이터 처리 완료 (5단계 또는 11단계)                    │
└─────────────────────────────────────────────────────────────┘
                    ↓
        ┌───────────┴───────────┐
        │                       │
        ↓                       ↓
┌───────────────┐      ┌───────────────┐
│ 실시간 모드   │      │ 저장 모드     │
│ (realtime)    │      │ (save)        │
└───────────────┘      └───────────────┘
        │                       │
        ↓                       ↓
┌───────────────────┐  ┌───────────────────┐
│ SSE 스트림        │  │ DB 조회 API       │
│ /api/location/    │  │ GET /api/location │
│ stream/[patientId]│  │ /device/[deviceId]│
└───────────────────┘  └───────────────────┘
        │                       │
        ↓                       ↓
┌───────────────────┐  ┌───────────────────┐
│ useLocationStream │  │ fetchLocationData │
│ 훅                │  │ (수동 조회)       │
└───────────────────┘  └───────────────────┘
        │                       │
        └───────────┬───────────┘
                    ↓
        ┌───────────────────────┐
        │ MapView 컴포넌트        │
        │ - 마커 표시             │
        │ - 경로선 표시           │
        │ - 팝업 정보             │
        └───────────────────────┘
```

---

### 실시간 모드: SSE 스트림을 통한 지도 표시

#### 12단계: SSE 스트림 연결

**API 엔드포인트:** `GET /api/location/stream/[patientId]`

**입력 (Request):**
```http
GET /api/location/stream/patient-uuid-1234?token=eyJhbGc...
```

**처리:**
1. 인증 토큰 검증
2. EventEmitter 리스너 등록
3. ReadableStream 생성
4. 초기 연결 확인 메시지 전송
5. Heartbeat 주기적 전송 (30초마다)

**출력 (SSE 스트림):**
```
data: {"type":"connected","patientId":"patient-uuid-1234","timestamp":"2024-01-15T10:30:00Z"}

data: {"id":"temp-1705123456789-abc123","patientId":"patient-uuid-1234","deviceId":"simulator-738327","latitude":37.5665,"longitude":126.9780,"timestamp":"2024-01-15T10:30:00Z","isSimulation":true}

data: {"type":"heartbeat","timestamp":"2024-01-15T10:30:30Z"}
```

**이벤트 형식:**
- `connected`: 연결 확인
- `heartbeat`: 연결 유지 (30초마다)
- 위치 데이터: LocationLog 형식의 JSON

---

#### 13단계: 클라이언트 SSE 수신

**함수:** `useLocationStream(patientId, options)`

**입력:**
```typescript
{
  patientId: string,              // 환자 UUID
  options: {
    enabled?: boolean,            // 활성화 여부 (기본값: true)
    maxLocations?: number         // 최대 위치 개수 (기본값: 100)
  }
}
```

**처리 과정:**

1. **EventSource 생성:**
   ```typescript
   const url = `/api/location/stream/${patientId}?token=${token}`;
   const eventSource = new EventSource(url);
   ```

2. **연결 성공 처리:**
   ```typescript
   eventSource.onopen = () => {
     setIsConnected(true);
     setError(null);
   };
   ```

3. **위치 데이터 수신:**
   ```typescript
   eventSource.onmessage = (event) => {
     const location = JSON.parse(event.data) as LocationLog;
     setLocations(prev => {
       // 중복 제거 및 최대 개수 제한
       const existingIndex = prev.findIndex(l => l.id === location.id);
       if (existingIndex >= 0) {
         const updated = [...prev];
         updated[existingIndex] = location;
         return updated;
       }
       return [location, ...prev].slice(0, maxLocations);
     });
   };
   ```

4. **에러 처리 및 재연결:**
   ```typescript
   eventSource.onerror = () => {
     // 최대 5회까지 재연결 시도
     if (reconnectAttempts < maxReconnectAttempts) {
       setTimeout(() => connect(), 3000);
     }
   };
   ```

**출력:**
```typescript
{
  locations: LocationLog[],       // 수신된 위치 데이터 배열
  isConnected: boolean,           // 연결 상태
  error: Error | null,            // 에러 정보
  latestLocation: LocationLog | null,  // 최신 위치
  reconnect: () => void          // 수동 재연결 함수
}
```

**LocationLog 배열 예시:**
```typescript
[
  {
    id: "temp-1705123456789-abc123",
    patientId: "patient-uuid-1234",
    deviceId: "simulator-738327",
    latitude: 37.5665,
    longitude: 126.9780,
    timestamp: new Date("2024-01-15T10:30:00Z"),
    isSimulation: true,
    // ... 기타 필드
  },
  // ... 이전 위치 데이터들
]
```

---

### 저장 모드: DB 조회를 통한 지도 표시

#### 12단계: 위치 데이터 조회 API

**API 엔드포인트:** `GET /api/location/device/[deviceId]`

**입력 (Request):**
```http
GET /api/location/device/simulator-738327?dataSource=all&limit=100&offset=0
```

**쿼리 파라미터:**
- `dataSource`: `'real'` | `'simulation'` | `'all'` (기본값: `'all'`)
- `limit`: 조회할 최대 개수 (기본값: 100)
- `offset`: 페이지 오프셋 (기본값: 0)
- `startTime`: 시작 시간 (ISO 8601 형식, 선택)
- `endTime`: 종료 시간 (ISO 8601 형식, 선택)

**처리:**
1. 디바이스 조회
2. 데이터 소스 필터링 (DB 레벨)
3. 시간 범위 필터링 (선택)
4. 페이지네이션 적용
5. 위치 로그 조회

**출력 (Response):**
```json
{
  "locations": [
    {
      "id": "uuid-1234-5678",
      "patientId": "patient-uuid-1234",
      "deviceId": "simulator-738327",
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2024-01-15T10:30:00Z",
      "isSimulation": true,
      "accuracy": 10,
      "speed": 50.5,
      "batteryLevel": 85
    }
  ],
  "total": 150,
  "limit": 100,
  "offset": 0,
  "hasMore": true
}
```

---

#### 13단계: 클라이언트 데이터 조회

**함수:** `fetchLocationData(deviceId, options)`

**입력:**
```typescript
{
  deviceId: string,
  options: {
    dataSource?: 'real' | 'simulation' | 'all',
    limit?: number,
    offset?: number,
    startTime?: Date,
    endTime?: Date
  }
}
```

**처리:**
```typescript
const response = await fetch(
  `/api/location/device/${deviceId}?dataSource=${dataSource}&limit=${limit}&offset=${offset}`,
  {
    headers: {
      Authorization: `Bearer ${token}`
    }
  }
);
const data = await response.json();
```

**출력:**
```typescript
{
  locations: LocationLog[],
  total: number,
  limit: number,
  offset: number,
  hasMore: boolean
}
```

---

### 14단계: MapView 컴포넌트 렌더링

**컴포넌트:** `MapView`

**입력 (Props):**
```typescript
{
  location?: LocationLog | null,    // 최신 위치 (단일)
  locations?: LocationLog[],        // 위치 배열 (경로 표시용)
  height?: string,                  // 지도 높이 (기본값: '500px')
  maxPoints?: number,               // 최대 표시 포인트 수
  timeRange?: {                     // 시간 범위 필터
    start: Date,
    end: Date
  }
}
```

**처리 과정:**

1. **지도 초기화:**
   ```typescript
   <MapContainer
     center={[37.5665, 126.9780]}  // 기본 중심점
     zoom={13}
   >
     <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
   </MapContainer>
   ```

2. **위치 데이터 필터링 및 정규화:**
   ```typescript
   // 고정 위치 감지
   const stationaryResult = detectStationaryLocation(locations);
   
   // 실제 이동 필터링
   const filteredLocations = filterActualMovement(locations);
   
   // 최대 포인트 수 제한
   const simplifiedLocations = locations.slice(0, maxPoints || 100);
   ```

3. **마커 표시:**
   ```typescript
   // 최신 위치 마커
   {location && (
     <Marker 
       position={[location.latitude, location.longitude]}
       icon={L.icon({
         iconUrl: location.isSimulation
           ? 'marker-icon-orange.png'  // 시뮬레이션: 주황색
           : 'marker-icon-blue.png',   // 실제: 파란색
       })}
     >
       <Popup>
         <div>
           <p>{location.isSimulation ? '시뮬레이션 위치' : '현재 위치'}</p>
           <p>위도: {location.latitude.toFixed(6)}</p>
           <p>경도: {location.longitude.toFixed(6)}</p>
           <p>시간: {new Date(location.timestamp).toLocaleString()}</p>
         </div>
       </Popup>
     </Marker>
   )}
   ```

4. **경로선 표시:**
   ```typescript
   {filteredLocations.length > 1 && (
     <Polyline
       positions={filteredLocations.map(loc => 
         [loc.latitude, loc.longitude] as [number, number]
       )}
       pathOptions={{
         color: loc.isSimulation ? '#f97316' : '#3b82f6',  // 주황/파랑
         weight: 3,
         opacity: 0.7
       }}
     />
   )}
   ```

5. **고정 위치 원형 영역 표시:**
   ```typescript
   {stationaryResult.isStationary && (
     <Circle
       center={[stationaryResult.center.latitude, stationaryResult.center.longitude]}
       radius={stationaryResult.radius}
       pathOptions={{
         color: '#10b981',
         fillColor: '#10b981',
         fillOpacity: 0.2
       }}
     />
   )}
   ```

6. **지도 중심점 자동 업데이트:**
   ```typescript
   function MapUpdater({ location }: { location: LocationLog }) {
     const map = useMap();
     useEffect(() => {
       if (location) {
         map.setView([location.latitude, location.longitude], map.getZoom());
       }
     }, [location, map]);
     return null;
   }
   ```

**출력:**
- 지도에 마커 표시
- 경로선 표시 (위치가 2개 이상일 때)
- 팝업 정보 표시 (마커 클릭 시)
- 고정 위치 원형 영역 표시 (고정 위치 감지 시)

---

### 지도 표시 데이터 형식

#### 마커 표시용 LocationLog

```typescript
{
  id: string,                    // 위치 로그 ID
  patientId: string,             // 환자 UUID
  deviceId: string,              // 디바이스 ID
  latitude: number,              // 위도 (필수)
  longitude: number,             // 경도 (필수)
  altitude?: number,             // 고도
  accuracy?: number,             // 정확도 (미터)
  speed?: number,                // 속도 (m/s)
  heading?: number,              // 방향 (0-360도)
  batteryLevel: number,          // 배터리 레벨 (0-100)
  signalStrength?: number,       // 신호 강도
  timestamp: Date,               // 위치 측정 시간
  createdAt: Date,               // 데이터 생성 시간
  isSimulation?: boolean         // 시뮬레이션 여부
}
```

#### 마커 아이콘 구분

- **실제 데이터**: 파란색 마커 (`marker-icon-blue.png`)
- **시뮬레이션 데이터**: 주황색 마커 (`marker-icon-orange.png`)
- **시작 위치**: 초록색 마커 (`marker-icon-green.png`)

#### 경로선 색상 구분

- **실제 데이터 경로**: 파란색 (`#3b82f6`)
- **시뮬레이션 데이터 경로**: 주황색 (`#f97316`)

---

### 지도 표시 최적화

#### 1. 포인트 수 제한

**목적:** 성능 향상 및 가독성 개선

**방법:**
```typescript
// 최대 포인트 수 제한
const maxPoints = 100;
const simplifiedLocations = locations.slice(0, maxPoints);

// 또는 시간 간격으로 필터링
const filteredLocations = locations.filter((loc, index) => 
  index % 5 === 0  // 5개마다 하나씩 표시
);
```

#### 2. 경로선 단순화

**목적:** 많은 포인트가 있을 때 렌더링 성능 향상

**방법:**
```typescript
// Douglas-Peucker 알고리즘 사용 (선택사항)
import { simplify } from 'simplify-js';

const simplified = simplify(
  locations.map(loc => ({ x: loc.longitude, y: loc.latitude })),
  0.0001  // 허용 오차
);
```

#### 3. 지도 중심점 자동 업데이트

**목적:** 새로운 위치가 추가될 때 지도가 자동으로 이동

**방법:**
```typescript
// 최신 위치로 자동 이동 (실시간 모드)
{location && <MapUpdater location={location} />}
```

#### 4. 고정 위치 감지

**목적:** 같은 위치에 머물러 있을 때 원형 영역으로 표시

**방법:**
```typescript
const stationaryResult = detectStationaryLocation(locations);
// 반경 50m 이내에 5개 이상의 위치가 있으면 고정 위치로 판단
```

---

### 지도 표시 에러 처리

#### SSE 연결 실패

**에러:**
- 네트워크 오류
- 인증 실패
- 서버 오류

**처리:**
```typescript
eventSource.onerror = () => {
  setIsConnected(false);
  setError(new Error('SSE connection failed'));
  // 자동 재연결 시도 (최대 5회)
};
```

#### 데이터 조회 실패

**에러:**
- 디바이스를 찾을 수 없음
- 권한 없음
- 서버 오류

**처리:**
```typescript
try {
  const response = await fetch(...);
  if (!response.ok) {
    throw new Error(`Failed to fetch: ${response.status}`);
  }
} catch (error) {
  setError(error);
  // 사용자에게 에러 메시지 표시
}
```

#### 지도 렌더링 실패

**에러:**
- Leaflet 라이브러리 로드 실패
- 타일 서버 오류

**처리:**
```typescript
<MapErrorBoundary onRetry={handleRetry}>
  <MapView {...props} />
</MapErrorBoundary>
```

---

## 처리 상태 모니터링 (트래킹 테스트 화면)

### 현재 상태

트래킹 테스트 화면(`/tracking-map`)에서는 다음 정보를 확인할 수 있습니다:
- 디바이스 목록
- 위치 데이터 목록
- 최신 위치 정보
- 시뮬레이터 폴링 상태

### 개선 제안

트래킹 테스트 화면에서 위치 데이터 처리 상태를 실시간으로 확인할 수 있도록 다음 정보를 추가로 표시하는 것을 제안합니다:

#### 1. 처리 단계 상태 표시

**UI 구성:**
```
┌─────────────────────────────────────────┐
│ 위치 데이터 처리 상태                    │
├─────────────────────────────────────────┤
│ 1. 수신          ✅ 완료                 │
│ 2. 파싱          ✅ 완료                 │
│ 3. 디바이스 조회  ✅ 완료                 │
│ 4. 이벤트 브로드캐스트 ✅ 완료            │
│ 5. 저장 모드 확인 ✅ 완료 (저장 모드)     │
│ 6. DB 저장       ✅ 완료                 │
│ 7. 디바이스 업데이트 ✅ 완료              │
└─────────────────────────────────────────┘
```

**상태 값:**
- `pending`: 대기 중
- `processing`: 처리 중
- `completed`: 완료
- `error`: 오류

#### 2. 최근 처리 이력 표시

**데이터 형식:**
```typescript
interface ProcessingHistory {
  id: string;
  timestamp: Date;
  deviceId: string;
  steps: {
    step: string;
    status: 'pending' | 'processing' | 'completed' | 'error';
    duration?: number;  // 처리 시간 (ms)
    error?: string;
  }[];
  result: {
    broadcasted: boolean;
    saved: boolean;
    locationLogId?: string;
  };
}
```

**UI 구성:**
```
┌─────────────────────────────────────────┐
│ 최근 처리 이력 (최대 10개)               │
├─────────────────────────────────────────┤
│ [2024-01-15 10:30:01] simulator-738327  │
│   ✅ 수신 → ✅ 파싱 → ✅ 저장            │
│   위치 로그 ID: uuid-1234               │
│                                          │
│ [2024-01-15 10:30:06] simulator-738327  │
│   ✅ 수신 → ✅ 파싱 → ⚠️ 저장 실패      │
│   에러: Device not found                │
└─────────────────────────────────────────┘
```

#### 3. 실시간 처리 통계

**통계 항목:**
- 총 처리 건수
- 성공 건수
- 실패 건수
- 평균 처리 시간
- 최근 1분간 처리율

**UI 구성:**
```
┌─────────────────────────────────────────┐
│ 처리 통계                                │
├─────────────────────────────────────────┤
│ 총 처리: 1,234건                        │
│ 성공: 1,200건 (97.2%)                   │
│ 실패: 34건 (2.8%)                       │
│ 평균 처리 시간: 45ms                    │
│ 최근 1분: 12건/분                       │
└─────────────────────────────────────────┘
```

#### 4. 구현 방안

**옵션 1: API 엔드포인트 추가 (권장)**

**새로운 API:** `GET /api/location/processing-status`

**응답 형식:**
```json
{
  "currentProcessing": {
    "deviceId": "simulator-738327",
    "timestamp": "2024-01-15T10:30:01Z",
    "currentStep": "db_save",
    "steps": [
      {
        "step": "receive",
        "status": "completed",
        "duration": 5
      },
      {
        "step": "parse",
        "status": "completed",
        "duration": 10
      },
      {
        "step": "db_save",
        "status": "processing",
        "duration": 20
      }
    ]
  },
  "recentHistory": [
    {
      "id": "proc-001",
      "timestamp": "2024-01-15T10:30:01Z",
      "deviceId": "simulator-738327",
      "result": {
        "broadcasted": true,
        "saved": true,
        "locationLogId": "uuid-1234"
      },
      "totalDuration": 45
    }
  ],
  "statistics": {
    "total": 1234,
    "success": 1200,
    "failed": 34,
    "averageDuration": 45,
    "ratePerMinute": 12
  }
}
```

**옵션 2: 이벤트 기반 실시간 업데이트**

SSE 스트림을 통해 처리 상태를 실시간으로 전송:
- `/api/location/processing-status/stream`

**이벤트 형식:**
```json
{
  "type": "processing_start",
  "deviceId": "simulator-738327",
  "timestamp": "2024-01-15T10:30:01Z"
}

{
  "type": "processing_step",
  "deviceId": "simulator-738327",
  "step": "parse",
  "status": "completed",
  "duration": 10
}

{
  "type": "processing_complete",
  "deviceId": "simulator-738327",
  "result": {
    "broadcasted": true,
    "saved": true,
    "locationLogId": "uuid-1234"
  },
  "totalDuration": 45
}
```

#### 5. UI 컴포넌트 제안

**컴포넌트 위치:**
- `tracking-map/page.tsx`에 새로운 섹션 추가
- 또는 별도의 모달/사이드바로 표시

**컴포넌트 구조:**
```typescript
<Card>
  <CardHeader>
    <CardTitle>위치 데이터 처리 상태</CardTitle>
  </CardHeader>
  <CardContent>
    <ProcessingStatusSteps steps={currentSteps} />
    <ProcessingHistory history={recentHistory} />
    <ProcessingStatistics stats={statistics} />
  </CardContent>
</Card>
```

---

## 에러 처리

### 각 단계별 에러 처리

#### 1단계: 수신 에러
- **에러:** 요청 본문 파싱 실패
- **처리:** 400 Bad Request 반환
- **응답:**
  ```json
  {
    "error": "Invalid request body"
  }
  ```

#### 2단계: 서비스 제공자 감지 실패
- **에러:** 지원하지 않는 서비스 제공자
- **처리:** 기본값 'smarttag' 사용 또는 400 에러
- **응답:**
  ```json
  {
    "error": "Unsupported location service provider: unknown"
  }
  ```

#### 3단계: 파싱 에러
- **에러:** 필수 필드 누락, 형식 오류
- **처리:** 400 Bad Request 반환
- **응답:**
  ```json
  {
    "error": "Failed to parse location data",
    "details": "Device ID not found in location data"
  }
  ```

#### 4단계: 디바이스 조회 실패
- **에러:** 디바이스를 찾을 수 없음
- **처리:** 404 Not Found 반환
- **응답:**
  ```json
  {
    "error": "Device not found"
  }
  ```

#### 5단계: 이벤트 브로드캐스트 에러
- **에러:** 이벤트 발생 실패
- **처리:** 로그만 기록, 처리 계속 진행 (비중요)

#### 6단계: 환자 조회 실패
- **에러:** 환자를 찾을 수 없음
- **처리:** 기본값 'save' 모드 사용

#### 7-11단계: DB 저장 에러
- **에러:** 데이터 검증 실패, DB 오류
- **처리:** 에러 로그 기록, 500 에러 반환
- **응답:**
  ```json
  {
    "success": true,
    "saveMode": "save",
    "broadcasted": true,
    "saved": false,
    "error": "위치 로그 저장 실패: ..."
  }
  ```

---

## 성능 최적화

### 처리 시간 목표
- 전체 처리 시간: < 100ms
- 각 단계별 목표:
  - 수신: < 5ms
  - 파싱: < 10ms
  - 디바이스 조회: < 20ms
  - 이벤트 브로드캐스트: < 5ms
  - 저장 모드 확인: < 10ms
  - DB 저장: < 50ms

### 최적화 방안
1. **비동기 처리:** 이벤트 브로드캐스트는 비동기로 처리
2. **캐싱:** 디바이스 정보 캐싱 (TTL: 1분)
3. **배치 처리:** 여러 위치 데이터를 한 번에 처리 (향후)
4. **인덱스 최적화:** DB 쿼리 성능 향상

---

## 로깅

### 로그 레벨별 출력

**INFO 레벨:**
- 각 단계 시작/완료
- 처리 결과 요약

**DEBUG 레벨:**
- 상세한 입출력 데이터
- 중간 처리 결과

**WARN 레벨:**
- 이상치 감지
- 정확도 경고
- 재시도 시도

**ERROR 레벨:**
- 처리 실패
- 예외 발생

### 로그 예시

```
[Location Receive API] 수신된 요청 본문: {...}
[LocationProcessor] Parsing location data only (no DB save) with simulator adapter
[Location Receive API] 실시간 이벤트 브로드캐스트 완료
[Location Receive API] 저장 모드 - DB 저장 시작
[LocationProcessor] Processing location data with simulator adapter
[DB Supabase] 저장할 위치 로그 데이터: {...}
[DB Supabase] 저장된 위치 로그: {...}
[Location Receive API] DB 저장 완료: uuid-1234
```

---

## 참고 문서

- [시뮬레이터 기능 가이드](./SIMULATOR_FEATURE_GUIDE.md)
- [실시간 위치 모드 제안](./REALTIME_LOCATION_MODE_PROPOSAL.md)
- [위치 서비스 설정 가이드](../setup/LOCATION_SERVICE_CONFIG.md)

