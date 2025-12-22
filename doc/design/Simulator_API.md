# 📡 GPS Tracking Simulator REST API Reference

본 문서는 GPS Tracking Simulator의 REST API 엔드포인트에 대한 상세 설명입니다.

---

## 📌 개요

GPS Tracking Simulator는 시뮬레이션 중인 데이터를 외부에서 조회할 수 있는 REST API를 제공합니다. 이를 통해 외부 모니터링 시스템, 대시보드, 또는 다른 애플리케이션에서 실시간 시뮬레이션 데이터에 접근할 수 있습니다.

**Base URL**: `http://localhost:3000/api/simulation`

---

## 🔐 인증

현재 버전에서는 인증이 구현되지 않았습니다. 향후 버전에서 API 키 기반 인증을 추가할 예정입니다.

---

## 📋 API 엔드포인트

### 1. 시뮬레이션 상태 조회

시뮬레이션의 현재 상태(재생 중, 일시정지, 정지) 및 진행 상황을 조회합니다.

**엔드포인트**: `GET /api/simulation/status`

**Query Parameters**:
- `id` (optional): 시뮬레이션 ID (기본값: `default`)

**응답 예시**:
```json
{
  "success": true,
  "data": {
    "id": "default",
    "status": "playing",
    "currentIndex": 45,
    "totalPoints": 120,
    "progress": 38,
    "playbackSpeed": 2,
    "startTime": 1234567890000,
    "elapsedTime": 90,
    "lastUpdated": 1234567890123
  }
}
```

**응답 필드 설명**:
- `status`: `"playing"` | `"paused"` | `"stopped"`
- `currentIndex`: 현재 재생 중인 포인트 인덱스 (0부터 시작)
- `totalPoints`: 전체 포인트 개수
- `progress`: 진행률 (0-100)
- `playbackSpeed`: 재생 속도 (1, 2, 4)
- `startTime`: 재생 시작 시간 (epoch milliseconds, null일 수 있음)
- `elapsedTime`: 경과 시간 (초)
- `lastUpdated`: 마지막 업데이트 시간 (epoch milliseconds)

**에러 응답**:
```json
{
  "error": "시뮬레이션을 찾을 수 없습니다.",
  "code": "SIMULATION_NOT_FOUND"
}
```

---

### 2. 현재 위치 조회

시뮬레이션 중인 현재 위치 정보를 조회합니다.

**엔드포인트**: `GET /api/simulation/position`

**Query Parameters**:
- `id` (optional): 시뮬레이션 ID (기본값: `default`)
- `deviceId` (optional): 디바이스 ID 필터링

**응답 예시**:
```json
{
  "success": true,
  "data": {
    "simulationId": "default",
    "position": {
      "deviceId": "default",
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
    "progress": 38,
    "lastUpdated": 1234567890123
  }
}
```

**응답 필드 설명**:
- `position.latitude`: 위도
- `position.longitude`: 경도
- `position.timestamp`: 타임스탬프 (epoch milliseconds)
- `position.speed`: 속도 (m/s, optional)
- `position.course`: 방향 (도, optional)
- `position.altitude`: 고도 (미터, optional)
- `position.accuracy`: 정확도 (미터, optional)

**에러 응답**:
```json
{
  "error": "시뮬레이션 위치 데이터를 찾을 수 없습니다.",
  "code": "POSITION_NOT_FOUND"
}
```

---

### 3. 위치 히스토리 조회

시뮬레이션 중 기록된 위치 히스토리를 조회합니다.

**엔드포인트**: `GET /api/simulation/history`

**Query Parameters**:
- `id` (optional): 시뮬레이션 ID (기본값: `default`)
- `deviceId` (optional): 디바이스 ID 필터링
- `from` (optional): 시작 타임스탬프 (epoch milliseconds)
- `to` (optional): 종료 타임스탬프 (epoch milliseconds)
- `limit` (optional): 반환할 최대 개수 (기본값: 100, 최대: 1000)

**응답 예시**:
```json
{
  "success": true,
  "data": {
    "simulationId": "default",
    "positions": [
      {
        "deviceId": "default",
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": 1234567890000,
        "speed": 50.5,
        "course": 180,
        "altitude": 50,
        "accuracy": 10,
        "index": 45
      },
      {
        "deviceId": "default",
        "latitude": 37.5670,
        "longitude": 126.9785,
        "timestamp": 1234567891000,
        "speed": 51.0,
        "course": 180,
        "altitude": 50,
        "accuracy": 10,
        "index": 46
      }
    ],
    "total": 120,
    "returned": 100,
    "from": null,
    "to": null,
    "limit": 100
  }
}
```

**응답 필드 설명**:
- `positions`: 위치 데이터 배열 (최신순 정렬)
- `total`: 필터링된 전체 개수
- `returned`: 실제 반환된 개수
- `from`, `to`: 적용된 시간 범위 필터
- `limit`: 요청한 최대 개수

**참고**: 히스토리는 최대 1000개까지만 저장됩니다 (FIFO 방식).

---

## 🔄 상태 업데이트 API (내부 사용)

클라이언트에서 시뮬레이션 상태를 서버에 동기화하기 위한 엔드포인트입니다. 외부에서 직접 호출할 필요는 없습니다.

### POST /api/simulation/status

시뮬레이션 상태를 업데이트합니다.

**Request Body**:
```json
{
  "id": "default",
  "status": "playing",
  "currentIndex": 45,
  "totalPoints": 120,
  "playbackSpeed": 2,
  "startTime": 1234567890000,
  "elapsedTime": 90
}
```

### POST /api/simulation/position

현재 위치를 업데이트합니다.

**Request Body**:
```json
{
  "simulationId": "default",
  "position": {
    "deviceId": "default",
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": 1234567890000,
    "speed": 50.5
  },
  "index": 45,
  "totalPoints": 120
}
```

### POST /api/simulation/history

히스토리에 위치를 추가합니다.

**Request Body**:
```json
{
  "simulationId": "default",
  "position": {
    "deviceId": "default",
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": 1234567890000,
    "speed": 50.5
  },
  "index": 45
}
```

### DELETE /api/simulation/history

히스토리를 초기화합니다.

**Query Parameters**:
- `id` (optional): 시뮬레이션 ID (기본값: `default`)

---

## 📝 사용 예시

### cURL 예시

```bash
# 시뮬레이션 상태 조회
curl http://localhost:3000/api/simulation/status

# 현재 위치 조회
curl http://localhost:3000/api/simulation/position

# 히스토리 조회 (최근 50개)
curl "http://localhost:3000/api/simulation/history?limit=50"

# 특정 시간 범위의 히스토리 조회
curl "http://localhost:3000/api/simulation/history?from=1234567890000&to=1234567900000"
```

### JavaScript 예시

```javascript
// 시뮬레이션 상태 조회
async function getSimulationStatus() {
  const response = await fetch('http://localhost:3000/api/simulation/status');
  const data = await response.json();
  console.log('Status:', data.data);
}

// 현재 위치 조회
async function getCurrentPosition() {
  const response = await fetch('http://localhost:3000/api/simulation/position');
  const data = await response.json();
  console.log('Position:', data.data.position);
}

// 주기적으로 위치 조회 (폴링)
setInterval(async () => {
  const response = await fetch('http://localhost:3000/api/simulation/position');
  const data = await response.json();
  updateMapMarker(data.data.position);
}, 1000); // 1초마다
```

### Python 예시

```python
import requests
import time

# 시뮬레이션 상태 조회
def get_simulation_status():
    response = requests.get('http://localhost:3000/api/simulation/status')
    return response.json()

# 현재 위치 조회
def get_current_position():
    response = requests.get('http://localhost:3000/api/simulation/position')
    return response.json()

# 주기적으로 위치 조회
while True:
    data = get_current_position()
    if data['success']:
        position = data['data']['position']
        print(f"Lat: {position['latitude']}, Lng: {position['longitude']}")
    time.sleep(1)
```

---

## ⚠️ 제한 사항 및 주의사항

### 1. 메모리 기반 저장소
- 현재 구현은 메모리 기반으로, 서버 재시작 시 모든 데이터가 초기화됩니다.
- 프로덕션 환경에서는 Redis 등 영구 저장소 사용을 권장합니다.

### 2. 히스토리 크기 제한
- 히스토리는 최대 1000개까지만 저장됩니다.
- 초과 시 가장 오래된 데이터부터 삭제됩니다 (FIFO).

### 3. 단일 시뮬레이션
- 현재는 단일 시뮬레이션만 지원합니다 (`id=default`).
- 다중 시뮬레이션 지원은 향후 버전에서 추가될 예정입니다.

### 4. CORS
- 개발 환경에서는 CORS가 허용되어 있습니다.
- 프로덕션 환경에서는 적절한 CORS 설정이 필요합니다.

### 5. Rate Limiting
- 현재는 Rate Limiting이 구현되지 않았습니다.
- 향후 버전에서 추가될 예정입니다.

---

## 🔮 향후 계획

### Phase 2 기능
- [ ] API 키 기반 인증
- [ ] Rate Limiting
- [ ] Redis 기반 영구 저장소
- [ ] 다중 시뮬레이션 지원
- [ ] WebSocket 스트리밍 API
- [ ] Server-Sent Events (SSE) 지원

---

## 📚 관련 문서

- [Traccar API 문서](https://www.traccar.org/traccar-api/)
- [UseCase 문서](./usecase.md)
- [사용자 가이드](./user_guide.md)

---

**문서 버전**: 1.0  
**최종 업데이트**: 2024년

