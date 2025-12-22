# 위치 서비스 설정 가이드

이 문서는 CareLink 플랫폼의 위치 서비스 추상화 시스템 설정 방법을 설명합니다.

## 개요

CareLink는 다양한 위치 서비스(Smart Tag2, Traccar, Simulator)를 지원하는 추상화된 위치 서비스 아키텍처를 제공합니다. 환경 변수를 통해 위치 서비스 제공자를 선택하고 설정할 수 있습니다.

### 지원하는 위치 서비스

1. **Simulator (시뮬레이션 모드)** - 기본값
   - 실제 디바이스 없이 앱의 모든 기능을 테스트할 수 있는 가상 환경
   - 시뮬레이터 서버와 연동하여 위치 데이터 생성
   - 개발 및 테스트 목적으로 사용

2. **Smart Tag2**
   - 삼성 SmartThings Smart Tag2 연동
   - 웹훅을 통한 실시간 위치 업데이트

3. **Traccar**
   - Traccar GPS 추적 플랫폼 연동
   - 다양한 GPS 디바이스 지원

## 환경 변수 설정

### 기본 설정

#### `LOCATION_SERVICE_PROVIDER`

기본 위치 서비스 제공자를 지정합니다.

```env
LOCATION_SERVICE_PROVIDER=smarttag  # 또는 traccar
```

**지원되는 값:**
- `simulator`: 시뮬레이션 모드 (기본값, 실제 디바이스 없이 테스트 가능)
- `smarttag`: SmartThings Smart Tag2
- `traccar`: Traccar GPS 추적 플랫폼

### Smart Tag2 설정

#### `SMARTTHINGS_WEBHOOK_SECRET`

SmartThings 웹훅 서명 검증을 위한 시크릿 키입니다.

```env
SMARTTHINGS_WEBHOOK_SECRET=your_webhook_secret_here
```

### Simulator 설정

#### `SIMULATOR_API_URL`

시뮬레이터 서버의 API URL입니다.

```env
SIMULATOR_API_URL=http://localhost:3000/api/simulation
# 또는
SIMULATOR_API_URL=https://simulator.example.com/api/simulation
```

#### `SIMULATOR_POLLING_INTERVAL`

시뮬레이터에서 위치 데이터를 조회하는 간격(초)입니다. 기본값은 5초입니다.

```env
SIMULATOR_POLLING_INTERVAL=5
```

#### `SIMULATOR_MAX_RETRIES`

시뮬레이터 API 호출 실패 시 최대 재시도 횟수입니다. 기본값은 3회입니다.

```env
SIMULATOR_MAX_RETRIES=3
```

#### `SIMULATOR_RETRY_DELAY`

시뮬레이터 API 호출 실패 시 재시도 대기 시간(밀리초)입니다. 기본값은 1000ms입니다.

```env
SIMULATOR_RETRY_DELAY=1000
```

### Traccar 설정

#### `TRACCAR_API_URL`

Traccar 서버의 API URL입니다.

```env
TRACCAR_API_URL=http://localhost:8082
# 또는
TRACCAR_API_URL=https://traccar.example.com
```

#### `TRACCAR_API_KEY`

Traccar API 인증을 위한 API 키입니다 (선택사항).

```env
TRACCAR_API_KEY=your_api_key_here
```

#### `TRACCAR_WEBHOOK_SECRET`

Traccar 웹훅 검증을 위한 시크릿 키입니다 (선택사항).

```env
TRACCAR_WEBHOOK_SECRET=your_webhook_secret_here
```

## 설정 예시

### Simulator 모드 사용 시 (기본값, 권장)

```env
LOCATION_SERVICE_PROVIDER=simulator
SIMULATOR_API_URL=http://localhost:3000/api/simulation
SIMULATOR_POLLING_INTERVAL=5
SIMULATOR_MAX_RETRIES=3
SIMULATOR_RETRY_DELAY=1000
```

**참고**: Simulator 모드는 실제 디바이스 없이도 앱의 모든 기능을 테스트할 수 있습니다. 개발 및 테스트 단계에서 권장됩니다.

### Smart Tag2 사용 시

```env
LOCATION_SERVICE_PROVIDER=smarttag
SMARTTHINGS_WEBHOOK_SECRET=your_smartthings_secret
```

### Traccar 사용 시

```env
LOCATION_SERVICE_PROVIDER=traccar
TRACCAR_API_URL=http://localhost:8082
TRACCAR_API_KEY=your_api_key
TRACCAR_WEBHOOK_SECRET=your_webhook_secret
```

## API 엔드포인트

### 통합 위치 수신 API

**엔드포인트:** `POST /api/location/receive`

모든 위치 서비스의 데이터를 수신할 수 있는 통합 엔드포인트입니다.

**헤더 (선택사항):**
- `X-Location-Service-Provider`: 서비스 제공자 지정 (`smarttag` 또는 `traccar`)
  - 지정하지 않으면 데이터 형식을 자동으로 감지합니다.

**요청 예시:**

```bash
# Smart Tag 형식
curl -X POST http://localhost:3000/api/location/receive \
  -H "Content-Type: application/json" \
  -H "X-Location-Service-Provider: smarttag" \
  -d '{
    "deviceId": "RF7Y9B6RCFXAMB",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10,
      "timestamp": "2025-01-15T10:30:00Z"
    },
    "batteryLevel": 85
  }'

# Traccar 형식
curl -X POST http://localhost:3000/api/location/receive \
  -H "Content-Type: application/json" \
  -H "X-Location-Service-Provider: traccar" \
  -d '{
    "deviceId": "12345",
    "latitude": 37.5665,
    "longitude": 126.9780,
    "fixTime": "2025-01-15T10:30:00Z",
    "speed": 0,
    "course": 0
  }'
```

### SmartThings 웹훅

**엔드포인트:** `POST /api/webhooks/smartthings`

SmartThings에서 위치 업데이트 시 자동으로 호출됩니다.

### Traccar 웹훅

**엔드포인트:** `POST /api/webhooks/traccar`

Traccar 서버에서 위치 업데이트 시 자동으로 호출됩니다.

**Traccar 웹훅 설정:**
1. Traccar 관리자 페이지에 로그인
2. Settings > Webhooks로 이동
3. 새 웹훅 추가:
   - URL: `https://your-domain.com/api/webhooks/traccar`
   - Event Type: `positionUpdate`
   - HTTP Method: `POST`

## 서비스 전환 방법

### Simulator에서 실제 디바이스로 전환

1. 디바이스 설정 페이지에서 위치 서비스 제공자 변경
2. 환경 변수 수정 (필요한 경우):
   ```env
   LOCATION_SERVICE_PROVIDER=smarttag  # 또는 traccar
   ```
3. 해당 서비스의 웹훅 설정 (Smart Tag2 또는 Traccar)
4. 애플리케이션 재시작

### Smart Tag2에서 Traccar로 전환

1. 환경 변수 수정:
   ```env
   LOCATION_SERVICE_PROVIDER=traccar
   TRACCAR_API_URL=http://your-traccar-server:8082
   ```

2. Traccar 웹훅 설정 (위 참조)

3. 애플리케이션 재시작

### Traccar에서 Smart Tag2로 전환

1. 환경 변수 수정:
   ```env
   LOCATION_SERVICE_PROVIDER=smarttag
   ```

2. 애플리케이션 재시작

## 데이터 형식

### Simulator 데이터 형식

```typescript
{
  deviceId: string;
  location: {
    latitude: number;
    longitude: number;
    altitude?: number;
    accuracy?: number;
    timestamp: Date | string;
    speed?: number;
    heading?: number;
  };
  batteryLevel?: number;
  isSimulation: true;  // 시뮬레이션 데이터 플래그
}
```

### Smart Tag2 데이터 형식

```typescript
{
  deviceId: string;
  location: {
    latitude: number;
    longitude: number;
    altitude?: number;
    accuracy?: number;
    timestamp: Date | string;
    speed?: number;
    heading?: number;
  };
  batteryLevel?: number;
  signalStrength?: number;
  isSimulation?: boolean;
}
```

### Traccar 데이터 형식

```typescript
{
  deviceId: string | number;
  latitude: number;
  longitude: number;
  altitude?: number;
  accuracy?: number;
  fixTime: string | number;  // ISO 8601 또는 Unix timestamp
  speed?: number;
  course?: number;  // 0-360도
  battery?: number;
  rssi?: number;
}
```

## 문제 해결

### 위치 데이터가 저장되지 않음

1. 환경 변수가 올바르게 설정되었는지 확인
2. 디바이스가 데이터베이스에 등록되어 있는지 확인
3. 로그에서 오류 메시지 확인

### 서비스 제공자 자동 감지 실패

- `X-Location-Service-Provider` 헤더를 명시적으로 지정하세요.
- 데이터 형식이 올바른지 확인하세요.

### Traccar 웹훅이 작동하지 않음

1. Traccar 서버에서 웹훅 URL이 올바르게 설정되었는지 확인
2. `TRACCAR_WEBHOOK_SECRET`이 설정되어 있으면 Traccar에서도 동일한 시크릿을 사용해야 합니다.
3. 방화벽 설정 확인

## Simulator 모드 사용 가이드

### 시뮬레이터 디바이스 등록

1. 설정 페이지(`/settings`)로 이동
2. "새 기기 등록" 버튼 클릭
3. 위치 서비스 제공자로 "시뮬레이션 모드" 선택 (기본값)
4. 다음 정보 입력:
   - **Simulation ID**: 시뮬레이터 서버에서 사용할 시뮬레이션 ID (기본값: `default`)
   - **폴링 간격 (초)**: 위치 데이터 조회 간격 (권장: 5초)
   - **자동 시작**: 디바이스 등록 시 자동으로 위치 수집 시작 (권장)

### 시뮬레이터 제어

- **시작**: 디바이스 카드의 재생 버튼(▶) 클릭
- **일시정지**: 일시정지 버튼(⏸) 클릭
- **중지**: 중지 버튼(⏹) 클릭

### 시뮬레이션 데이터와 실제 데이터 구분

- 지도에서 시뮬레이션 데이터는 주황색 마커와 점선 경로로 표시됩니다.
- 실제 데이터는 파란색 마커와 실선 경로로 표시됩니다.
- 위치 정보 카드에 "시뮬레이션" 배지가 표시됩니다.

### 트래킹 테스트 페이지 연동

트래킹 테스트 페이지(`/tracking-test`)에서 "시뮬레이터 데이터 포함" 옵션을 체크하면 시뮬레이션 데이터도 함께 조회할 수 있습니다.

## 추가 정보

- [Traccar 공식 문서](https://www.traccar.org/documentation/)
- [SmartThings 개발자 문서](https://developer.smartthings.com/)
- [시뮬레이터 기능 가이드](../design/SIMULATOR_FEATURE_GUIDE.md)

