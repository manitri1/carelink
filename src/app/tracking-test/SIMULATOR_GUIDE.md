# 트래킹 테스트에서 시뮬레이터 사용 가이드

## 개요

트래킹 테스트 페이지에서 시뮬레이터를 사용하여 위치 데이터를 테스트하는 방법을 안내합니다.

## 사전 준비

### 1. 시뮬레이터 서버 실행 확인

시뮬레이터 서버가 실행 중이어야 합니다. 기본적으로 `http://localhost:3000/api/simulation`에서 실행됩니다.

```bash
# 시뮬레이터 서버 상태 확인
curl http://localhost:3000/api/simulation/status
```

### 2. 환경 변수 설정

`.env.local` 파일에 다음 환경 변수가 설정되어 있는지 확인하세요:

```env
SIMULATOR_API_URL=http://localhost:3000/api/simulation
SIMULATOR_POLLING_INTERVAL=5
```

## 단계별 사용 방법

### Step 1: 시뮬레이터 디바이스 등록

1. **설정 페이지로 이동**
   - 사이드바에서 "설정" 메뉴 클릭
   - 또는 `/settings` 페이지로 직접 이동

2. **디바이스 등록**
   - "기기 추가" 버튼 클릭
   - 다음 정보 입력:
     - **환자 선택**: 테스트할 환자 선택
     - **기기 ID**: 고유한 디바이스 ID 입력 (예: `simulator-test-001`)
     - **위치 서비스 제공자**: **Simulator** 선택
     - **Simulation ID**: 시뮬레이터에서 사용할 ID (기본값: `default`)
     - **폴링 간격**: 위치 데이터 조회 간격 (초 단위, 기본값: 5초)
     - **자동 시작**: 체크하면 디바이스 등록 시 자동으로 위치 수집 시작

3. **디바이스 등록 완료**
   - "등록" 버튼 클릭하여 디바이스 등록

### Step 2: 시뮬레이터 수집 시작 (자동 시작이 꺼진 경우)

디바이스 목록에서 시뮬레이터 디바이스의 **재생 버튼(▶)** 클릭하여 위치 수집을 시작합니다.

### Step 3: 트래킹 테스트 페이지에서 확인

1. **트래킹 테스트 페이지로 이동**
   - `/tracking-test` 페이지로 이동

2. **디바이스 ID 입력**
   - Step 1에서 등록한 디바이스 ID 입력 (예: `simulator-test-001`)

3. **위치 데이터 조회**
   - "위치 조회" 버튼 클릭
   - 또는 자동 새로고침 설정 (샘플링 간격 설정)

4. **데이터 확인**
   - **제어 탭**: 수집된 위치 데이터 통계 확인
   - **지도 탭**: 지도에 위치 궤적 시각화
   - **데이터 탭**: 수집된 모든 위치 데이터 목록

## 시뮬레이터 제어

### 디바이스 설정 페이지에서 제어

디바이스 목록에서 시뮬레이터 디바이스의 제어 버튼을 사용할 수 있습니다:

- **▶ 재생**: 시뮬레이터 위치 수집 시작
- **⏸ 일시정지**: 시뮬레이터 위치 수집 일시정지
- **⏹ 중지**: 시뮬레이터 위치 수집 중지

### API를 통한 제어

```bash
# 시뮬레이터 시작
curl -X POST http://localhost:3000/api/simulator/start \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "your-device-id"}'

# 시뮬레이터 일시정지
curl -X POST http://localhost:3000/api/simulator/pause \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "your-device-id"}'

# 시뮬레이터 중지
curl -X POST http://localhost:3000/api/simulator/stop \
  -H "Content-Type: application/json" \
  -d '{"deviceId": "your-device-id"}'

# 시뮬레이터 상태 확인
curl "http://localhost:3000/api/simulator/status?deviceId=your-device-id"
```

## 시뮬레이터 데이터 특징

시뮬레이터에서 생성된 위치 데이터는 다음과 같은 특징을 가집니다:

- **isSimulation**: `true`로 표시됨
- **정확도**: 시뮬레이터에서 제공하는 정확도 값
- **속도/방향**: 시뮬레이터에서 계산된 값
- **배터리 레벨**: 시뮬레이터에서 제공하지 않으면 `undefined`

## 트래킹 테스트 페이지 필터링

트래킹 테스트 페이지에서는 기본적으로 시뮬레이션 데이터를 제외합니다 (`includeSimulation: false`).

시뮬레이터 데이터를 포함하려면:

1. 트래킹 테스트 페이지의 API 호출 부분을 수정하거나
2. 시뮬레이터 데이터도 포함하도록 필터 옵션 추가

## 문제 해결

### 시뮬레이터 데이터가 표시되지 않는 경우

1. **시뮬레이터 서버 실행 확인**
   ```bash
   curl http://localhost:3000/api/simulation/status
   ```

2. **디바이스 설정 확인**
   - 디바이스의 `locationServiceProvider`가 `simulator`인지 확인
   - `simulatorConfig`에 올바른 `simulationId`가 설정되어 있는지 확인

3. **시뮬레이터 수집 상태 확인**
   - 디바이스 설정 페이지에서 시뮬레이터 상태 확인
   - 재생 중인지 확인

4. **API 로그 확인**
   - 브라우저 개발자 도구의 콘솔에서 API 호출 로그 확인
   - 서버 로그에서 시뮬레이터 수집 로그 확인

### 시뮬레이터가 시작되지 않는 경우

1. **시뮬레이터 서버 연결 확인**
   - `SIMULATOR_API_URL` 환경 변수 확인
   - 네트워크 연결 확인

2. **디바이스 설정 확인**
   - `simulatorConfig`가 올바르게 설정되어 있는지 확인
   - `simulationId`가 시뮬레이터 서버에 존재하는지 확인

## 참고 자료

- [Simulator API 문서](../../../doc/design/Simulator_API.md)
- [시뮬레이터 통합 설계](../../../doc/design/SIMULATOR_INTEGRATION_REVIEW.md)
- [트래킹 테스트 페이지 README](./README.md)

