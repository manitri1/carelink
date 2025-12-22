# 시뮬레이터 데이터 수집 방식 변경 가이드

## 개요

시뮬레이터 데이터 수집 방식을 폴링 방식에서 직접 전송 방식으로 변경합니다. 시뮬레이터 서비스(`localhost:3010`)가 주기적으로 CareLink의 `/api/location/receive` API를 직접 호출하도록 변경하여, 다른 디바이스(Smart Tag2, Traccar)와 동일한 데이터 수집 경로를 사용합니다.

---

## 변경 사항 요약

### 변경 전
- CareLink 서버의 `location-collector.ts`가 주기적으로 시뮬레이터 API를 폴링
- 서버 시작 시 자동으로 폴링 시작 (`instrumentation.ts`)

### 변경 후
- 시뮬레이터 서비스가 주기적으로 CareLink API를 직접 호출
- CareLink 서버의 폴링 로직 제거 또는 비활성화
- 모든 디바이스가 동일한 경로로 데이터 수집

---

## CareLink 측 수정 가이드

### 1단계: instrumentation.ts 수정

**파일:** `carelink/src/instrumentation.ts`

**변경 내용:**
- `startPollingForAllDevices()` 호출 제거 또는 환경 변수로 제어

**수정 방법:**

#### 옵션 A: 완전 제거 (권장)

```typescript:carelink/src/instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // 시뮬레이터가 직접 전송하는 경우 폴링 로직 제거
    // const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
    // startPollingForAllDevices().catch(console.error);
    console.log("[Instrumentation] 시뮬레이터는 직접 전송 방식을 사용합니다.");
  }
}
```

#### 옵션 B: 환경 변수로 제어 (하위 호환성)

```typescript:carelink/src/instrumentation.ts
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    // 환경 변수로 폴링 방식 제어
    // SIMULATOR_DIRECT_SEND=true: 시뮬레이터가 직접 전송 (폴링 비활성화)
    // SIMULATOR_DIRECT_SEND=false 또는 미설정: 기존 폴링 방식 유지
    if (process.env.SIMULATOR_DIRECT_SEND !== 'true') {
      console.log("[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 시작...");
      const { startPollingForAllDevices } = await import('@/lib/simulator/location-collector');
      startPollingForAllDevices().catch(console.error);
      console.log("[Instrumentation] 시뮬레이터 위치 수집 서비스 초기화 완료");
    } else {
      console.log("[Instrumentation] 시뮬레이터는 직접 전송 방식을 사용합니다. 폴링 비활성화됨.");
    }
  }
}
```

**권장:** 옵션 B (환경 변수로 제어)
- 기존 시스템과의 호환성 유지
- 점진적 마이그레이션 가능
- 테스트 및 롤백 용이

---

### 2단계: 환경 변수 설정

**파일:** `.env.local` 또는 `.env`

**추가할 환경 변수:**

```bash
# 시뮬레이터 직접 전송 방식 활성화
SIMULATOR_DIRECT_SEND=true

# 기존 환경 변수는 유지 (하위 호환성)
# SIMULATOR_API_URL=http://localhost:3010
# SIMULATOR_POLLING_INTERVAL=5
```

---

### 3단계: location-collector.ts 유지 (선택사항)

**파일:** `carelink/src/lib/simulator/location-collector.ts`

**변경 내용:**
- 파일은 유지하되, 사용하지 않음
- 향후 완전 제거 가능
- 또는 수동 폴링 시작용으로 유지 (관리자 기능)

**참고:**
- `location-collector.ts`의 함수들은 그대로 유지
- `instrumentation.ts`에서 호출하지 않으면 자동으로 실행되지 않음
- 필요시 수동으로 `startPollingForDevice()` 호출 가능

---

### 4단계: API 엔드포인트 확인

**파일:** `carelink/src/app/api/location/receive/route.ts`

**확인 사항:**
- 시뮬레이터 데이터를 정상적으로 수신하는지 확인
- 헤더 `X-Location-Service-Provider: simulator` 처리 확인
- `SimulatorAdapter`가 정상적으로 동작하는지 확인

**현재 상태:**
- 이미 시뮬레이터 데이터를 처리할 수 있도록 구현되어 있음
- 추가 수정 불필요

---

### 5단계: 상태 조회 API 유지

**파일:** `carelink/src/app/api/simulator/status/route.ts`

**변경 내용:**
- 상태 조회 API는 유지
- 폴링 상태 대신 시뮬레이터 서비스 상태 조회로 변경 가능 (선택사항)

**현재 상태:**
- 폴링 상태를 조회하는 API
- 시뮬레이터가 직접 전송하는 경우, 폴링 상태는 항상 `isActive: false`가 됨
- 필요시 시뮬레이터 서비스 상태를 조회하도록 변경 가능

---

### 6단계: 테스트

**테스트 시나리오:**

1. **환경 변수 설정**
   ```bash
   SIMULATOR_DIRECT_SEND=true
   ```

2. **서버 재시작**
   ```bash
   npm run dev
   ```

3. **로그 확인**
   - `[Instrumentation] 시뮬레이터는 직접 전송 방식을 사용합니다.` 메시지 확인
   - `[Simulator Collector]` 관련 로그가 나타나지 않아야 함

4. **시뮬레이터 데이터 수신 확인**
   - 시뮬레이터 서비스가 CareLink API를 호출하는지 확인
   - `/api/location/receive` 로그에서 시뮬레이터 데이터 수신 확인

5. **트래킹 맵 확인**
   - 시뮬레이터 위치 데이터가 지도에 표시되는지 확인
   - 실시간 업데이트가 정상적으로 동작하는지 확인

---

## 시뮬레이터 측 수정 가이드

### 1단계: 환경 변수 설정

**파일:** `.env` 또는 환경 설정 파일

**추가할 환경 변수:**

```bash
# CareLink API URL
CARE_LINK_API_URL=http://localhost:3000

# 데이터 전송 주기 (초)
SIMULATOR_SEND_INTERVAL=5

# 재시도 설정
SIMULATOR_MAX_RETRIES=3
SIMULATOR_RETRY_DELAY=1000
```

**프로덕션 환경:**
```bash
CARE_LINK_API_URL=https://your-carelink-domain.com
SIMULATOR_SEND_INTERVAL=5
```

---

### 2단계: 위치 데이터 전송 모듈 생성

**파일:** `src/services/carelink-client.ts` (또는 적절한 경로)

**구현 예시:**

```typescript
// 시뮬레이터 서비스 내부
interface CareLinkClientConfig {
  apiUrl: string;
  sendInterval: number; // 초
  maxRetries: number;
  retryDelay: number; // 밀리초
}

interface PositionData {
  deviceId: string;
  latitude: number;
  longitude: number;
  timestamp: number;
  speed?: number;
  course?: number;
  altitude?: number;
  accuracy?: number;
  simulationId?: string;
  batteryLevel?: number;
}

class CareLinkClient {
  private config: CareLinkClientConfig;
  private sendIntervalId: NodeJS.Timeout | null = null;
  private isRunning = false;

  constructor(config: CareLinkClientConfig) {
    this.config = config;
  }

  /**
   * 위치 데이터를 CareLink API로 전송
   */
  async sendLocationData(position: PositionData): Promise<boolean> {
    let retries = 0;

    while (retries < this.config.maxRetries) {
      try {
        const response = await fetch(`${this.config.apiUrl}/api/location/receive`, {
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
              speed: position.speed,
              course: position.course,
              altitude: position.altitude,
              accuracy: position.accuracy,
            },
            simulationId: position.simulationId,
            batteryLevel: position.batteryLevel,
          }),
        });

        if (response.ok) {
          const result = await response.json();
          console.log(`[CareLink Client] 위치 데이터 전송 성공: deviceId=${position.deviceId}`, result);
          return true;
        } else {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(`API 응답 오류: ${response.status} - ${errorData.error || 'Unknown error'}`);
        }
      } catch (error) {
        retries++;
        console.error(`[CareLink Client] 위치 데이터 전송 실패 (재시도 ${retries}/${this.config.maxRetries}):`, error);

        if (retries < this.config.maxRetries) {
          await this.delay(this.config.retryDelay);
        } else {
          console.error(`[CareLink Client] 최대 재시도 횟수 초과. 위치 데이터 전송 실패:`, error);
          return false;
        }
      }
    }

    return false;
  }

  /**
   * 주기적으로 위치 데이터 전송 시작
   */
  start(getCurrentPosition: () => PositionData | null): void {
    if (this.isRunning) {
      console.warn('[CareLink Client] 이미 실행 중입니다.');
      return;
    }

    this.isRunning = true;
    console.log(`[CareLink Client] 위치 데이터 전송 시작: ${this.config.sendInterval}초 간격`);

    // 즉시 한 번 전송
    const position = getCurrentPosition();
    if (position) {
      this.sendLocationData(position).catch(console.error);
    }

    // 주기적으로 전송
    this.sendIntervalId = setInterval(() => {
      const position = getCurrentPosition();
      if (position) {
        this.sendLocationData(position).catch(console.error);
      } else {
        console.warn('[CareLink Client] 현재 위치 데이터가 없습니다.');
      }
    }, this.config.sendInterval * 1000);
  }

  /**
   * 위치 데이터 전송 중지
   */
  stop(): void {
    if (this.sendIntervalId) {
      clearInterval(this.sendIntervalId);
      this.sendIntervalId = null;
    }
    this.isRunning = false;
    console.log('[CareLink Client] 위치 데이터 전송 중지');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default CareLinkClient;
```

---

### 3단계: 시뮬레이터 서비스에 통합

**파일:** 시뮬레이터 서비스의 메인 파일 (예: `src/index.ts`, `src/app.ts`)

**통합 예시:**

```typescript
import CareLinkClient from './services/carelink-client';

// 환경 변수에서 설정 읽기
const careLinkConfig = {
  apiUrl: process.env.CARE_LINK_API_URL || 'http://localhost:3000',
  sendInterval: parseInt(process.env.SIMULATOR_SEND_INTERVAL || '5', 10),
  maxRetries: parseInt(process.env.SIMULATOR_MAX_RETRIES || '3', 10),
  retryDelay: parseInt(process.env.SIMULATOR_RETRY_DELAY || '1000', 10),
};

// CareLink 클라이언트 생성
const careLinkClient = new CareLinkClient(careLinkConfig);

// 현재 위치를 가져오는 함수 (시뮬레이터 서비스에 따라 다름)
function getCurrentPosition(): PositionData | null {
  // 시뮬레이터 서비스의 현재 위치 조회 로직
  // 예시:
  const simulation = getActiveSimulation();
  if (!simulation || !simulation.currentPosition) {
    return null;
  }

  return {
    deviceId: simulation.deviceId,
    latitude: simulation.currentPosition.latitude,
    longitude: simulation.currentPosition.longitude,
    timestamp: simulation.currentPosition.timestamp,
    speed: simulation.currentPosition.speed,
    course: simulation.currentPosition.course,
    altitude: simulation.currentPosition.altitude,
    accuracy: simulation.currentPosition.accuracy,
    simulationId: simulation.id,
    batteryLevel: simulation.batteryLevel,
  };
}

// 시뮬레이터 시작 시 CareLink 클라이언트 시작
function startSimulator() {
  // ... 기존 시뮬레이터 시작 로직 ...

  // CareLink 클라이언트 시작
  careLinkClient.start(getCurrentPosition);
}

// 시뮬레이터 중지 시 CareLink 클라이언트 중지
function stopSimulator() {
  // ... 기존 시뮬레이터 중지 로직 ...

  // CareLink 클라이언트 중지
  careLinkClient.stop();
}

// 서버 종료 시 정리
process.on('SIGTERM', () => {
  careLinkClient.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  careLinkClient.stop();
  process.exit(0);
});
```

---

### 4단계: 에러 처리 및 로깅

**추가 고려사항:**

1. **연결 실패 처리**
   - CareLink 서버가 다운된 경우 재시도 로직
   - 일정 횟수 실패 시 로그 기록 및 알림

2. **네트워크 오류 처리**
   - 타임아웃 설정
   - 네트워크 오류와 API 오류 구분

3. **로깅**
   - 전송 성공/실패 로그
   - 전송 주기 및 통계 정보

**개선된 에러 처리 예시:**

```typescript
async sendLocationData(position: PositionData): Promise<boolean> {
  let retries = 0;

  while (retries < this.config.maxRetries) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10초 타임아웃

      const response = await fetch(`${this.config.apiUrl}/api/location/receive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Location-Service-Provider': 'simulator',
        },
        body: JSON.stringify({
          // ... 위치 데이터 ...
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const result = await response.json();
        console.log(`[CareLink Client] 위치 데이터 전송 성공: deviceId=${position.deviceId}`);
        return true;
      } else {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API 응답 오류: ${response.status} - ${errorData.error || 'Unknown error'}`);
      }
    } catch (error) {
      retries++;
      
      if (error instanceof Error && error.name === 'AbortError') {
        console.error(`[CareLink Client] 요청 타임아웃 (재시도 ${retries}/${this.config.maxRetries})`);
      } else {
        console.error(`[CareLink Client] 위치 데이터 전송 실패 (재시도 ${retries}/${this.config.maxRetries}):`, error);
      }

      if (retries < this.config.maxRetries) {
        await this.delay(this.config.retryDelay * retries); // 지수 백오프
      } else {
        console.error(`[CareLink Client] 최대 재시도 횟수 초과. 위치 데이터 전송 실패:`, error);
        // 필요시 알림 시스템에 전송
        return false;
      }
    }
  }

  return false;
}
```

---

### 5단계: 테스트

**테스트 시나리오:**

1. **환경 변수 설정**
   ```bash
   CARE_LINK_API_URL=http://localhost:3000
   SIMULATOR_SEND_INTERVAL=5
   ```

2. **시뮬레이터 서비스 시작**
   ```bash
   npm start
   # 또는
   node dist/index.js
   ```

3. **로그 확인**
   - `[CareLink Client] 위치 데이터 전송 시작` 메시지 확인
   - 주기적으로 `[CareLink Client] 위치 데이터 전송 성공` 메시지 확인

4. **CareLink 서버 로그 확인**
   - `/api/location/receive` 로그에서 시뮬레이터 데이터 수신 확인
   - `X-Location-Service-Provider: simulator` 헤더 확인

5. **트래킹 맵 확인**
   - 시뮬레이터 위치 데이터가 지도에 표시되는지 확인
   - 실시간 업데이트가 정상적으로 동작하는지 확인

6. **에러 시나리오 테스트**
   - CareLink 서버를 중지하고 재시도 로직 확인
   - 네트워크 오류 시나리오 테스트

---

## 마이그레이션 체크리스트

### CareLink 측
- [ ] `instrumentation.ts` 수정 (환경 변수로 제어)
- [ ] `.env.local`에 `SIMULATOR_DIRECT_SEND=true` 추가
- [ ] 서버 재시작 및 로그 확인
- [ ] 시뮬레이터 데이터 수신 확인
- [ ] 트래킹 맵에서 시뮬레이터 위치 표시 확인

### 시뮬레이터 측
- [ ] `CareLinkClient` 클래스 생성
- [ ] 환경 변수 설정 (`.env`)
- [ ] 시뮬레이터 서비스에 통합
- [ ] 에러 처리 및 로깅 추가
- [ ] 테스트 및 검증

---

## 롤백 계획

### 문제 발생 시 롤백 방법

**CareLink 측:**
1. `.env.local`에서 `SIMULATOR_DIRECT_SEND=true` 제거 또는 `false`로 설정
2. 서버 재시작
3. 기존 폴링 방식으로 복구

**시뮬레이터 측:**
1. `CareLinkClient` 시작 코드 주석 처리
2. 시뮬레이터 서비스 재시작
3. CareLink 서버의 폴링 방식 사용

---

## 주의사항

1. **동시 실행 방지**
   - 폴링 방식과 직접 전송 방식을 동시에 사용하지 않도록 주의
   - 중복 데이터 수집 방지

2. **환경 변수 동기화**
   - CareLink와 시뮬레이터의 환경 변수가 올바르게 설정되었는지 확인
   - 프로덕션 환경에서는 절대 URL 사용

3. **에러 모니터링**
   - 전송 실패 시 로그 모니터링
   - 알림 시스템 연동 고려

4. **성능 고려**
   - 전송 주기 조정 (5초 ~ 30초)
   - 네트워크 부하 고려

---

## 추가 개선 사항

### 향후 개선 가능한 기능

1. **상태 모니터링 API**
   - 시뮬레이터 서비스 상태를 CareLink에서 조회
   - 전송 통계 및 에러율 모니터링

2. **동적 전송 주기 조정**
   - CareLink에서 시뮬레이터에 전송 주기 조정 요청
   - 시뮬레이션 상태에 따른 자동 조정

3. **배치 전송**
   - 여러 위치 데이터를 한 번에 전송
   - 네트워크 효율성 향상

4. **인증 추가**
   - API 키 또는 토큰 기반 인증
   - 보안 강화

