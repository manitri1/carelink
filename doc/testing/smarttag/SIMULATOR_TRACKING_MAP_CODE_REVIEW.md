# 시뮬레이션 트래킹 맵 코드 점검 결과

## 점검 일시
2025년 1월

## 점검 범위
- 시뮬레이터 폴링 서비스 (`location-collector.ts`)
- 서버 시작 시 자동 초기화
- API 경로 및 데이터 흐름
- 디바이스 ID 매칭 로직

---

## ✅ 정상 작동하는 부분

### 1. 폴링 서비스 로직
**파일:** `src/lib/simulator/location-collector.ts`

- ✅ 폴링 시작/중지 함수 구현 완료
- ✅ 에러 처리 및 재시도 로직 구현
- ✅ 여러 API 경로 시도 로직 구현
- ✅ 폴링 상태 관리 (메모리 기반)

### 2. 디바이스 등록 시 자동 폴링 시작
**파일:** `src/app/api/devices/route.ts:152`

```typescript
if (device.locationServiceProvider === 'simulator' && device.simulatorConfig?.autoStart !== false) {
  startPollingForDevice(device);
}
```
- ✅ 디바이스 등록 시 `autoStart !== false`이면 자동으로 폴링 시작
- ✅ 에러 처리 포함

### 3. LocationProcessor 통합
**파일:** `src/lib/location/services/location-processor.ts`

- ✅ SimulatorAdapter 등록 완료
- ✅ 데이터 변환 및 저장 로직 정상
- ✅ `isSimulation = true` 플래그 설정

### 4. 수동 폴링 시작 API
**파일:** `src/app/api/simulator/start/route.ts`

- ✅ 수동으로 폴링을 시작할 수 있는 API 엔드포인트 존재
- ✅ 인증 및 검증 로직 포함

---

## ✅ 해결된 문제점

### 1. 서버 시작 시 자동 폴링 초기화 ✅ **해결됨**

**이전 문제:**
- `startPollingForAllDevices()` 함수는 존재하지만 서버 시작 시 자동으로 호출되지 않음
- 서버 재시작 후 기존 디바이스들의 폴링이 자동으로 재개되지 않음

**해결:**
- `src/instrumentation.ts` 파일 생성 완료
- `next.config.ts`에 `experimental.instrumentationHook = true` 추가 완료
- 서버 시작 시 자동으로 `startPollingForAllDevices()` 호출됨

**구현 파일:**
- `src/instrumentation.ts`: 서버 시작 시 자동 폴링 초기화
- `next.config.ts`: instrumentationHook 활성화

---

### 2. 폴링 상태가 메모리에만 저장됨 ⚠️ **현재 상태 유지**

**현재 상태:**
- 폴링 상태가 `Map` 객체에만 저장되어 서버 재시작 시 손실
- 서버 재시작 후 어떤 디바이스가 폴링 중이었는지 알 수 없음

**현재 코드:**
```typescript
// src/lib/simulator/location-collector.ts:12-13
const pollingStates = new Map<string, SimulatorPollingState>();
const pollingIntervals = new Map<string, NodeJS.Timeout>();
```

**참고:**
- `instrumentation.ts`를 통해 서버 시작 시 자동으로 폴링이 재개되므로 실질적인 문제는 없음
- 향후 Redis로 전환 가능 (주석에 명시됨)

**영향:**
- 서버 재시작 시 모든 폴링이 중지됨
- 수동으로 다시 시작해야 함

**해결 방법:**
- 데이터베이스에 폴링 상태 저장 (선택사항)
- 또는 서버 시작 시 모든 활성 디바이스 폴링 자동 재개

---

### 3. API 경로 불확실성 ⚠️

**문제:**
- GPS Tracking Simulator의 실제 API 경로가 불명확
- 여러 경로를 시도하지만 모두 실패할 경우 에러 발생

**현재 코드:**
```typescript
// src/lib/simulator/location-collector.ts:39-44
const possiblePaths = [
  `${SIMULATOR_API_URL}/api/simulation/position`,
  `${SIMULATOR_API_URL}/simulation/position`,
  `${SIMULATOR_API_URL}/api/position`,
  `${SIMULATOR_API_URL}/position`,
];
```

**확인 필요:**
- GPS Tracking Simulator의 실제 API 엔드포인트 경로
- CORS 설정이 올바른지

**해결 방법:**
- GPS Tracking Simulator 문서 확인
- 실제 API 경로 테스트
- 환경 변수로 경로 설정 가능하도록 개선

---

### 4. 디바이스 ID 매칭 로직 복잡성 ⚠️

**문제:**
- `deviceId` 추출 로직이 복잡하고 여러 fallback 사용
- Simulator API 응답에 `deviceId`가 없을 경우 `simulationId` 사용
- CareLink에 등록된 `deviceId`와 Simulator의 `deviceId`가 다를 수 있음

**현재 코드:**
```typescript
// src/lib/location/services/adapters/simulator-adapter.ts:68-84
extractDeviceId(rawData: any): string {
  if (rawData.position?.deviceId) return String(rawData.position.deviceId);
  if (rawData.deviceId) return String(rawData.deviceId);
  if (rawData.simulationId) return String(rawData.simulationId); // fallback
  throw new Error('Device ID not found');
}
```

**확인 필요:**
- GPS Tracking Simulator API 응답에 `deviceId`가 포함되는가?
- `simulationId`를 `deviceId`로 사용해도 되는가?

**해결 방법:**
- Simulator API 응답 형식 확인
- `deviceId` 매칭 로직 명확화

---

### 5. 에러 발생 시 폴링 자동 중지 ⚠️

**문제:**
- 최대 재시도 횟수(MAX_RETRIES=3) 초과 시 폴링이 자동으로 중지됨
- 일시적인 네트워크 오류로 인해 폴링이 중지될 수 있음

**현재 코드:**
```typescript
// src/lib/simulator/location-collector.ts:145-148
if (state.errorCount >= MAX_RETRIES) {
  console.error(`Max retries exceeded for device ${deviceId}, stopping polling`);
  stopPollingForDevice(deviceId);
}
```

**영향:**
- 일시적인 오류로 인해 폴링이 영구적으로 중지될 수 있음
- 수동으로 다시 시작해야 함

**해결 방법:**
- 재시도 로직 개선 (지수 백오프)
- 에러 카운트 리셋 로직 추가
- 폴링 상태 모니터링 및 알림

---

### 6. 환경 변수 기본값 의존 ⚠️

**문제:**
- `SIMULATOR_API_URL` 환경 변수가 없을 경우 `http://localhost:3010` 사용
- 포트 번호가 다를 경우 수정 필요

**현재 코드:**
```typescript
// src/lib/simulator/location-collector.ts:18
const SIMULATOR_API_URL = process.env.SIMULATOR_API_URL || 'http://localhost:3010';
```

**확인 필요:**
- 실제 GPS Tracking Simulator 포트 번호
- 환경 변수 설정 여부

---

## 📋 점검 체크리스트

### 코드 구조
- [x] 폴링 서비스 로직 구현 완료
- [x] 디바이스 등록 시 자동 폴링 시작
- [x] LocationProcessor 통합 완료
- [x] 수동 폴링 시작 API 존재
- [ ] **서버 시작 시 자동 초기화 없음** ❌
- [ ] **폴링 상태 영구 저장 없음** ❌

### 데이터 흐름
- [x] Simulator API 호출 로직
- [x] 데이터 변환 로직
- [x] 데이터베이스 저장 로직
- [x] `isSimulation` 플래그 설정
- [ ] API 경로 확인 필요 ⚠️
- [ ] 디바이스 ID 매칭 확인 필요 ⚠️

### 에러 처리
- [x] 재시도 로직 구현
- [x] 에러 로깅
- [ ] 재시도 로직 개선 필요 ⚠️
- [ ] 폴링 상태 모니터링 없음 ⚠️

---

## 🔧 권장 개선 사항

### 우선순위 높음

1. **서버 시작 시 자동 폴링 초기화 추가**
   - `src/instrumentation.ts` 파일 생성
   - `startPollingForAllDevices()` 호출
   - 서버 재시작 후 자동으로 폴링 재개

2. **API 경로 확인 및 문서화**
   - GPS Tracking Simulator의 실제 API 경로 확인
   - 환경 변수로 설정 가능하도록 개선

3. **디바이스 ID 매칭 로직 명확화**
   - Simulator API 응답 형식 확인
   - `deviceId` vs `simulationId` 사용 규칙 명확화

### 우선순위 중간

4. **폴링 상태 모니터링 API 추가**
   - 현재 폴링 중인 디바이스 목록 조회
   - 폴링 상태 및 에러 정보 조회

5. **재시도 로직 개선**
   - 지수 백오프 적용
   - 에러 카운트 리셋 로직

### 우선순위 낮음

6. **폴링 상태 영구 저장**
   - 데이터베이스에 폴링 상태 저장 (선택사항)
   - 서버 재시작 시 상태 복원

---

## 📝 다음 단계

1. **즉시 확인 필요:**
   - GPS Tracking Simulator의 실제 API 경로
   - Simulator API 응답 형식
   - `deviceId` vs `simulationId` 사용 규칙

2. **구현 필요:**
   - 서버 시작 시 자동 폴링 초기화 (`instrumentation.ts`)
   - 폴링 상태 모니터링 API

3. **테스트 필요:**
   - 서버 재시작 후 폴링 자동 재개 테스트
   - API 경로 연결 테스트
   - 디바이스 ID 매칭 테스트

---

## 결론

**전체 평가:** 코드 구조는 잘 구현되어 있으나, **서버 시작 시 자동 초기화가 없어** 서버 재시작 후 폴링이 자동으로 재개되지 않는 것이 가장 큰 문제입니다.

**즉시 조치 필요:**
1. `instrumentation.ts` 파일 생성하여 서버 시작 시 자동 폴링 초기화
2. GPS Tracking Simulator API 경로 및 응답 형식 확인

**예상 원인:**
서버 재시작 후 폴링이 자동으로 재개되지 않아, GPS Tracking Simulator가 실행 중이어도 CareLink에서 데이터를 수집하지 않는 것으로 보입니다.

