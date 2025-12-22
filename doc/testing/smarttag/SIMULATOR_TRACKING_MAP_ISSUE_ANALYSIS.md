# 시뮬레이션 데이터가 트래킹 맵에 나타나지 않는 문제 분석

## 문제 상황

GPS Tracking Simulator (`localhost:3010`)에서 시뮬레이션을 실행 중이지만, CareLink의 시뮬레이션 트래킹 맵(`/tracking-map`)에 데이터가 표시되지 않음.

## 데이터 흐름 분석

### 정상적인 데이터 흐름

```
GPS Tracking Simulator (localhost:3010)
    ↓
    [시뮬레이션 재생 중]
    ↓
CareLink 폴링 서비스 (location-collector.ts)
    ↓
    [주기적으로 위치 데이터 조회]
    ↓
    GET http://localhost:3010/api/simulation/position
    ↓
LocationProcessor (simulator-adapter.ts)
    ↓
    [데이터 변환 및 저장]
    ↓
    POST /api/location/receive
    ↓
데이터베이스 (location_logs)
    ↓
    [is_simulation = true로 저장]
    ↓
트래킹 맵 (/tracking-map)
    ↓
    GET /api/location/device/[deviceId]?dataSource=simulation
    ↓
    [지도에 표시]
```

## 발견된 문제점

### 1. 폴링 서비스 실행 상태 불확실

**문제:**
- 시뮬레이터 폴링 서비스(`location-collector.ts`)가 실행 중인지 확인 불가
- 서버 재시작 시 폴링 상태가 메모리에서 손실됨
- `startPollingForAllDevices()` 함수가 서버 시작 시 자동 호출되는지 불명확

**확인 필요:**
- [ ] 서버 시작 시 자동으로 모든 시뮬레이터 디바이스 폴링이 시작되는가?
- [ ] 디바이스 등록 시 `autoStart`가 true인데도 폴링이 시작되지 않는 경우가 있는가?
- [ ] 폴링 상태를 확인할 수 있는 모니터링 API가 있는가?

**관련 코드:**
- `src/lib/simulator/location-collector.ts` - 폴링 서비스
- `src/app/api/devices/route.ts:152` - 디바이스 등록 시 폴링 시작

---

### 2. GPS Tracking Simulator API 경로 불일치

**문제:**
- CareLink는 `http://localhost:3010/api/simulation/position`을 호출
- 실제 GPS Tracking Simulator의 API 경로가 다를 수 있음
- 여러 경로를 시도하지만 모두 실패할 경우 기본값 반환

**확인 필요:**
- [ ] GPS Tracking Simulator의 실제 API 엔드포인트 경로는 무엇인가?
- [ ] `localhost:3010/api/simulation/position`이 실제로 존재하는가?
- [ ] CORS 설정이 올바른가?

**관련 코드:**
- `src/lib/simulator/location-collector.ts:39-44` - API 경로 시도 목록
- `src/app/api/simulation/position/route.ts:27-32` - 프록시 API 경로

**시도하는 경로:**
1. `http://localhost:3010/api/simulation/position`
2. `http://localhost:3010/simulation/position`
3. `http://localhost:3010/api/position`
4. `http://localhost:3010/position`

---

### 3. 디바이스 ID 및 Simulation ID 매칭 문제

**문제:**
- GPS Tracking Simulator에서 사용하는 `deviceId`와 CareLink에 등록된 `deviceId`가 일치하지 않을 수 있음
- `simulationId` 매칭 문제
- Simulator API 응답에 `deviceId`가 없을 경우 `simulationId`를 사용하는데, 이것이 CareLink의 `deviceId`와 일치하지 않을 수 있음

**확인 필요:**
- [ ] CareLink에 등록된 시뮬레이터 디바이스의 `deviceId`는 무엇인가?
- [ ] GPS Tracking Simulator에서 사용하는 `deviceId`는 무엇인가?
- [ ] `simulationId`가 올바르게 설정되어 있는가?

**관련 코드:**
- `src/lib/location/services/adapters/simulator-adapter.ts:68-84` - deviceId 추출 로직
- `src/lib/simulator/location-collector.ts:51` - API 호출 시 deviceId 전달

**deviceId 추출 우선순위:**
1. `rawData.position?.deviceId`
2. `rawData.deviceId`
3. `rawData.simulationId` (fallback)

---

### 4. 서버 재시작 시 폴링 상태 손실

**문제:**
- 폴링 상태가 메모리(`Map`)에만 저장되어 있어 서버 재시작 시 초기화됨
- 재시작 후 수동으로 폴링을 다시 시작해야 할 수 있음

**확인 필요:**
- [ ] 서버 재시작 후 폴링이 자동으로 재개되는가?
- [ ] `startPollingForAllDevices()`가 어디서 호출되는가?

**관련 코드:**
- `src/lib/simulator/location-collector.ts:12-13` - 메모리 기반 상태 저장
- `src/lib/simulator/location-collector.ts:212-229` - 모든 디바이스 폴링 시작 함수

---

### 5. API 응답 형식 불일치

**문제:**
- GPS Tracking Simulator의 실제 API 응답 형식과 CareLink가 기대하는 형식이 다를 수 있음
- `response.success`와 `response.data.position` 구조를 기대하지만 실제 응답이 다를 수 있음

**확인 필요:**
- [ ] GPS Tracking Simulator의 실제 API 응답 형식은 무엇인가?
- [ ] `success`, `data.position` 구조가 맞는가?

**관련 코드:**
- `src/lib/simulator/location-collector.ts:107` - 응답 검증
- `src/lib/location/services/adapters/simulator-adapter.ts:31-66` - 데이터 파싱

**기대하는 응답 형식:**
```json
{
  "success": true,
  "data": {
    "simulationId": "default",
    "position": {
      "deviceId": "string",
      "latitude": number,
      "longitude": number,
      "timestamp": number,
      "speed": number,
      "course": number,
      "altitude": number,
      "accuracy": number
    },
    "index": number,
    "totalPoints": number,
    "progress": number
  }
}
```

---

### 6. 환경 변수 설정 문제

**문제:**
- `SIMULATOR_API_URL` 환경 변수가 설정되지 않았을 경우 기본값 `http://localhost:3010` 사용
- 포트 번호나 URL이 잘못 설정되었을 수 있음

**확인 필요:**
- [ ] `.env` 파일에 `SIMULATOR_API_URL`이 설정되어 있는가?
- [ ] 포트 번호가 올바른가? (3010)

**관련 코드:**
- `src/lib/simulator/location-collector.ts:18` - 환경 변수 사용

---

### 7. 데이터 저장 후 조회 문제

**문제:**
- 데이터가 저장되었지만 `tracking-map`에서 조회되지 않을 수 있음
- `dataSource` 파라미터가 올바르게 전달되지 않을 수 있음
- 디바이스 선택이 올바르지 않을 수 있음

**확인 필요:**
- [ ] 데이터베이스에 실제로 데이터가 저장되었는가?
- [ ] `is_simulation = true`로 저장되었는가?
- [ ] `tracking-map`에서 올바른 디바이스를 선택했는가?
- [ ] `dataSource=simulation` 파라미터가 전달되는가?

**관련 코드:**
- `src/app/tracking-map/page.tsx:157` - API 호출
- `src/app/api/location/device/[deviceId]/route.ts:894` - dataSource 파라미터 처리

---

## 확인 체크리스트

### 1단계: GPS Tracking Simulator 확인

- [ ] GPS Tracking Simulator가 `localhost:3010`에서 실행 중인가?
- [ ] 시뮬레이션이 재생 중인가? (일시정지 상태가 아닌가?)
- [ ] API 엔드포인트가 실제로 존재하는가?
  ```bash
  curl http://localhost:3010/api/simulation/position?id=default&deviceId=YOUR_DEVICE_ID
  ```

### 2단계: CareLink 디바이스 확인

- [ ] 시뮬레이터 디바이스가 CareLink에 등록되어 있는가?
- [ ] 디바이스의 `deviceId`와 `simulationId`가 올바른가?
- [ ] `autoStart`가 `true`로 설정되어 있는가?
- [ ] 디바이스가 `isActive = true` 상태인가?

### 3단계: 폴링 서비스 확인

- [ ] 서버 로그에서 폴링 시작 메시지가 있는가?
  ```
  [Simulator Collector] Started polling for device {deviceId}
  ```
- [ ] 폴링이 실제로 실행 중인가?
- [ ] API 호출 로그가 있는가?
  ```
  [Simulator Collector] 🔄 시뮬레이터 API 호출 시도
  ```

### 4단계: 데이터 저장 확인

- [ ] 데이터베이스에 위치 데이터가 저장되었는가?
  ```sql
  SELECT * FROM location_logs 
  WHERE is_simulation = TRUE 
  ORDER BY created_at DESC 
  LIMIT 10;
  ```
- [ ] `device_id`가 올바른가?
- [ ] `timestamp`가 최신인가?

### 5단계: 트래킹 맵 확인

- [ ] 올바른 디바이스를 선택했는가?
- [ ] "시뮬레이션 데이터" 탭을 선택했는가?
- [ ] API 호출이 성공하는가?
  ```
  GET /api/location/device/{deviceId}?dataSource=simulation
  ```

---

## 디버깅 방법

### 1. 서버 로그 확인

다음 로그 메시지들을 확인:

```bash
# 폴링 시작 확인
[Simulator Collector] Started polling for device {deviceId}

# API 호출 확인
[Simulator Collector] 🔄 시뮬레이터 API 호출 시도: {url}
[Simulator Collector] ✅ 시뮬레이터 API 호출 성공
[Simulator Collector] 📦 응답 데이터: {data}

# 데이터 저장 확인
[Location Receive API] 위치 데이터 저장 완료
[DB Supabase] 저장된 위치 로그: {log}
```

### 2. 수동 API 테스트

```bash
# 1. GPS Tracking Simulator API 직접 호출
curl http://localhost:3010/api/simulation/position?id=default&deviceId=YOUR_DEVICE_ID

# 2. CareLink 프록시 API 호출
curl http://localhost:3000/api/simulation/position?id=default&deviceId=YOUR_DEVICE_ID

# 3. 위치 데이터 수신 API 테스트
curl -X POST http://localhost:3000/api/location/receive \
  -H "Content-Type: application/json" \
  -d '{
    "deviceId": "YOUR_DEVICE_ID",
    "location": {
      "latitude": 36.096391,
      "longitude": 129.331414,
      "timestamp": "2025-01-XX..."
    },
    "isSimulation": true
  }'
```

### 3. 데이터베이스 직접 확인

```sql
-- 최근 시뮬레이션 데이터 확인
SELECT 
  ll.id,
  d.device_id,
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  ll.is_simulation,
  ll.created_at
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE ll.is_simulation = TRUE
  AND d.device_id = 'YOUR_DEVICE_ID'
ORDER BY ll.timestamp DESC
LIMIT 20;
```

---

## 예상되는 해결 방법

### 방법 1: 폴링 서비스 수동 시작

디바이스가 등록되어 있지만 폴링이 시작되지 않은 경우:

```typescript
// API를 통해 수동으로 폴링 시작
POST /api/simulator/start
{
  "deviceId": "YOUR_DEVICE_ID"
}
```

### 방법 2: 환경 변수 설정

`.env` 파일에 추가:

```env
SIMULATOR_API_URL=http://localhost:3010
SIMULATOR_POLLING_INTERVAL=5
```

### 방법 3: 디바이스 재등록

폴링이 제대로 시작되지 않은 경우 디바이스를 삭제하고 재등록

### 방법 4: 서버 재시작

폴링 상태가 손실된 경우 서버 재시작 후 자동으로 재개되어야 함

---

## 다음 단계

1. **로그 확인**: 서버 로그에서 폴링 관련 메시지 확인
2. **API 테스트**: GPS Tracking Simulator API 직접 호출 테스트
3. **데이터베이스 확인**: 실제로 데이터가 저장되었는지 확인
4. **디바이스 설정 확인**: deviceId, simulationId, autoStart 설정 확인

문제가 지속되면 위의 체크리스트를 순서대로 확인하여 어느 단계에서 문제가 발생하는지 파악하세요.

