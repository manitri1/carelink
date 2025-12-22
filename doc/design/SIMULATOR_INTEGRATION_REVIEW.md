# Simulator 위치 서비스 통합 검토 문서

> **⚠️ 참고**: 이 문서는 초기 설계 및 검토 문서입니다. 현재 구현 상태는 [시뮬레이터 기능 가이드](./SIMULATOR_FEATURE_GUIDE.md)를 참조하세요.

**작성일:** 2025년 1월  
**목적:** GPS Tracking Simulator를 위치 서비스 제공자로 통합하여 시험 및 테스트 기능 제공  
**참조 문서:** 
- [시뮬레이터 기능 가이드](./SIMULATOR_FEATURE_GUIDE.md) ⭐ **최신 문서**
- [Simulator_API.md](./Simulator_API.md)

---

## 📋 목차

1. [개요](#1-개요)
2. [현재 시스템 구조 분석](#2-현재-시스템-구조-분석)
3. [통합 방안](#3-통합-방안)
4. [데이터베이스 스키마 변경](#4-데이터베이스-스키마-변경)
5. [구현 계획](#5-구현-계획)
6. [UI/UX 설계](#6-uiux-설계)
7. [기술적 고려사항](#7-기술적-고려사항)
8. [테스트 시나리오](#8-테스트-시나리오)

---

## 1. 개요

### 1.1 목적

GPS Tracking Simulator를 위치 서비스 제공자로 통합하여:
- 개발 및 테스트 환경에서 실제 기기 없이 위치 데이터 시뮬레이션
- 다양한 시나리오 테스트 (정상 이동, 이상 패턴, Geo-fence 이탈 등)
- AI 예측 모델 및 Geo-fencing 시스템 테스트
- 디바이스별로 Simulator 사용 여부 설정 가능

### 1.2 기대 효과

- ✅ **개발 효율성 향상**: 실제 기기 없이도 위치 추적 기능 테스트 가능
- ✅ **시나리오 테스트**: 다양한 이동 패턴 및 상황 시뮬레이션
- ✅ **통합 테스트**: 전체 시스템(위치 수집 → AI 예측 → 경보) 테스트
- ✅ **디버깅 용이성**: 예측 가능한 위치 데이터로 문제 재현

---

## 2. 현재 시스템 구조 분석

### 2.1 위치 서비스 추상화 시스템

**현재 구조:**
```
LocationProcessor
├─ SmartTagAdapter (Smart Tag2)
├─ TraccarAdapter (Traccar GPS)
└─ BaseAdapter (공통 로직)
```

**특징:**
- 어댑터 패턴으로 다양한 위치 서비스 지원
- 서비스 제공자 자동 감지 기능
- 환경 변수 기반 서비스 선택

### 2.2 Simulator API 구조

**주요 엔드포인트:**
- `GET /api/simulation/status` - 시뮬레이션 상태 조회
- `GET /api/simulation/position` - 현재 위치 조회
- `GET /api/simulation/history` - 위치 히스토리 조회

**데이터 형식:**
```json
{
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
  "progress": 38
}
```

### 2.3 디바이스 관리 시스템

**현재 Device 타입:**
```typescript
interface Device {
  id: string;
  patientId: string;
  deviceId: string;
  deviceType: 'BLE' | 'LoRa' | 'GPS';
  batteryLevel: number;
  lastSeen: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

**현재 제한사항:**
- 위치 서비스 제공자 정보 없음
- Simulator 연결 정보 없음

---

## 3. 통합 방안

### 3.1 아키텍처 설계

```
┌─────────────────────────────────────────┐
│         디바이스 설정 UI                  │
│  ┌───────────────────────────────────┐  │
│  │ 위치 서비스 제공자 선택             │  │
│  │ - Smart Tag2                      │  │
│  │ - Traccar                         │  │
│  │ - Simulator (신규)                │  │
│  └───────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │
│  │ Simulator 설정 (조건부 표시)        │  │
│  │ - Simulation ID                   │  │
│  │ - 폴링 간격 (초)                    │  │
│  │ - 자동 시작                        │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│      Device 테이블 (스키마 확장)          │
│  - location_service_provider             │
│  - simulator_config (JSON)              │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│    Simulator 위치 수집 서비스             │
│  ┌───────────────────────────────────┐  │
│  │ 백그라운드 폴링 서비스              │  │
│  │ - 등록된 Simulator 디바이스 조회    │  │
│  │ - 주기적으로 위치 데이터 조회      │  │
│  │ - LocationProcessor로 전달        │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│      LocationProcessor                   │
│  ┌───────────────────────────────────┐  │
│  │ SimulatorAdapter (신규)           │  │
│  │ - Simulator API 데이터 파싱       │  │
│  │ - LocationData 변환               │  │
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

### 3.2 데이터 흐름

**Simulator 위치 수집 흐름:**
```
1. 디바이스 등록 시 Simulator 선택
   └─ Device 테이블에 location_service_provider='simulator' 저장
   └─ simulator_config에 설정 저장

2. 백그라운드 서비스 시작
   └─ Simulator 사용 디바이스 조회
   └─ 각 디바이스별 폴링 시작

3. 주기적 위치 조회 (예: 5초마다)
   └─ GET /api/simulation/position?deviceId={deviceId}
   └─ 응답 데이터 수신

4. LocationProcessor로 전달
   └─ SimulatorAdapter로 데이터 변환
   └─ LocationData 형식으로 변환
   └─ DB 저장 및 이벤트 발행

5. 기존 시스템 처리
   └─ Geo-fencing 체크
   └─ AI 예측
   └─ 대시보드 업데이트
```

### 3.3 SimulatorAdapter 설계

**구현 내용:**
```typescript
class SimulatorAdapter extends BaseAdapter {
  getServiceName(): string {
    return 'simulator';
  }

  parseLocationData(rawData: any): LocationData {
    // Simulator API 응답 형식 파싱
    // { position: { latitude, longitude, timestamp, ... } }
  }

  extractDeviceId(rawData: any): string {
    // rawData.position.deviceId 또는 rawData.deviceId
  }

  extractBatteryLevel(rawData: any): number | undefined {
    // Simulator는 배터리 정보가 없을 수 있음
    // 기본값 또는 설정값 사용
  }

  extractIsSimulation(rawData: any): boolean {
    // Simulator는 항상 시뮬레이션 데이터
    return true;
  }
}
```

---

## 4. 데이터베이스 스키마 변경

### 4.1 Device 테이블 확장

**추가 필드:**
```sql
-- 위치 서비스 제공자
ALTER TABLE devices 
ADD COLUMN location_service_provider VARCHAR(50) 
DEFAULT 'smarttag' 
CHECK (location_service_provider IN ('smarttag', 'traccar', 'simulator'));

-- Simulator 설정 (JSON)
ALTER TABLE devices 
ADD COLUMN simulator_config JSONB;

-- 인덱스 추가
CREATE INDEX idx_devices_location_service_provider 
ON devices(location_service_provider) 
WHERE location_service_provider = 'simulator';
```

**simulator_config JSON 구조:**
```json
{
  "simulationId": "default",
  "pollingInterval": 5,
  "autoStart": true,
  "batteryLevel": 100
}
```

### 4.2 마이그레이션 파일

**파일:** `supabase/migrations/XXX_add_simulator_support.sql`

```sql
-- 위치 서비스 제공자 필드 추가
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS location_service_provider VARCHAR(50) 
DEFAULT 'smarttag';

-- 제약 조건 추가
ALTER TABLE devices 
ADD CONSTRAINT check_location_service_provider 
CHECK (location_service_provider IN ('smarttag', 'traccar', 'simulator'));

-- Simulator 설정 필드 추가
ALTER TABLE devices 
ADD COLUMN IF NOT EXISTS simulator_config JSONB;

-- 인덱스 추가
CREATE INDEX IF NOT EXISTS idx_devices_location_service_provider 
ON devices(location_service_provider) 
WHERE location_service_provider = 'simulator';

-- 기존 데이터 업데이트 (기본값 유지)
UPDATE devices 
SET location_service_provider = 'smarttag' 
WHERE location_service_provider IS NULL;
```

---

## 5. 구현 계획

### 5.1 Phase 1: 기본 통합 (1주)

**Day 1-2: 타입 및 인터페이스 확장**
- [ ] `LocationServiceProvider` 타입에 'simulator' 추가
- [ ] `Device` 타입에 `locationServiceProvider`, `simulatorConfig` 필드 추가
- [ ] `SimulatorConfig` 인터페이스 정의

**Day 3-4: SimulatorAdapter 구현**
- [ ] `SimulatorAdapter` 클래스 구현
- [ ] Simulator API 응답 형식 파싱
- [ ] LocationProcessor에 SimulatorAdapter 등록
- [ ] 단위 테스트 작성

**Day 5: 데이터베이스 마이그레이션**
- [ ] 마이그레이션 파일 작성
- [ ] 스키마 변경 적용
- [ ] 기존 데이터 마이그레이션

### 5.2 Phase 2: 백그라운드 서비스 (1주)

**Day 1-3: Simulator 위치 수집 서비스**
- [ ] `src/lib/simulator/location-collector.ts` 구현
- [ ] Simulator 사용 디바이스 조회 로직
- [ ] 폴링 서비스 구현
- [ ] 에러 처리 및 재시도 로직

**Day 4-5: API 엔드포인트 및 통합**
- [ ] Simulator 위치 수집 서비스 시작/중지 API
- [ ] LocationProcessor와 통합
- [ ] 통합 테스트

### 5.3 Phase 3: UI 구현 (1주)

**Day 1-2: 디바이스 설정 UI 확장**
- [ ] 위치 서비스 제공자 선택 드롭다운 추가
- [ ] Simulator 설정 섹션 추가 (조건부 표시)
- [ ] 폼 검증 및 제출 로직

**Day 3-4: 디바이스 목록 UI 개선**
- [ ] 위치 서비스 제공자 표시
- [ ] Simulator 상태 표시 (재생 중/일시정지/정지)
- [ ] Simulator 제어 버튼 (시작/중지)

**Day 5: 테스트 및 최적화**
- [ ] UI 테스트
- [ ] 사용자 경험 개선
- [ ] 문서화

---

## 6. UI/UX 설계

### 6.1 디바이스 등록 다이얼로그

**기존 필드:**
- 환자 선택
- 기기 ID
- 기기 타입 (BLE/LoRa/GPS)

**추가 필드:**
- **위치 서비스 제공자** (Select)
  - 옵션: Smart Tag2, Traccar, Simulator
  - 기본값: Smart Tag2

**조건부 표시 (Simulator 선택 시):**
- **Simulation ID** (Input)
  - 기본값: "default"
  - 도움말: "Simulator에서 사용하는 시뮬레이션 ID"
  
- **폴링 간격** (Input, number)
  - 기본값: 5초
  - 범위: 1-60초
  - 도움말: "Simulator에서 위치 데이터를 조회하는 간격"
  
- **자동 시작** (Checkbox)
  - 기본값: true
  - 도움말: "디바이스 등록 시 자동으로 위치 수집 시작"

### 6.2 디바이스 목록 카드

**기존 정보:**
- 기기 ID
- 배터리 레벨
- 기기 타입

**추가 정보:**
- **위치 서비스** (Badge)
  - Smart Tag2: 파란색
  - Traccar: 초록색
  - Simulator: 주황색

**Simulator 사용 디바이스 추가 정보:**
- **Simulator 상태** (Badge)
  - 재생 중: 초록색 "재생 중"
  - 일시정지: 노란색 "일시정지"
  - 정지: 회색 "정지"
  
- **제어 버튼** (Simulator 전용)
  - 시작/일시정지 토글 버튼
  - 중지 버튼

### 6.3 Simulator 설정 섹션

**새로운 설정 카드 추가:**
```
┌─────────────────────────────────────┐
│ 📡 Simulator 설정                   │
├─────────────────────────────────────┤
│ 위치 서비스: Simulator               │
│ Simulation ID: default              │
│ 폴링 간격: 5초                      │
│ 자동 시작: ✓                        │
│                                     │
│ [위치 수집 시작] [일시정지] [중지]   │
└─────────────────────────────────────┘
```

---

## 7. 기술적 고려사항

### 7.1 폴링 전략

**옵션 1: 서버 사이드 폴링 (권장)**
- Next.js API Route에서 백그라운드 작업 실행
- `node-cron` 또는 `setInterval` 사용
- 각 디바이스별 독립적인 폴링 타이머

**장점:**
- 클라이언트 연결 상태와 무관
- 중앙 집중식 관리
- 서버 리소스 효율적 사용

**단점:**
- 서버 재시작 시 상태 손실 (Redis 등 영구 저장소 필요)
- 다중 서버 환경에서 중복 실행 가능성

**옵션 2: 클라이언트 사이드 폴링**
- 브라우저에서 주기적으로 API 호출
- React Query의 `refetchInterval` 사용

**장점:**
- 구현 간단
- 서버 부하 분산

**단점:**
- 브라우저 종료 시 중단
- 다중 탭에서 중복 실행

**권장 사항:** 옵션 1 (서버 사이드 폴링) + Redis를 통한 상태 관리

### 7.2 상태 관리

**폴링 상태 저장:**
- Redis에 각 디바이스별 폴링 상태 저장
- Key: `simulator:polling:{deviceId}`
- Value: `{ isActive: boolean, lastPollTime: timestamp }`

**다중 서버 환경:**
- Redis Lock 사용하여 중복 실행 방지
- Leader Election 패턴 적용

### 7.3 에러 처리

**Simulator API 연결 실패:**
- 재시도 로직 (지수 백오프)
- 최대 재시도 횟수 초과 시 알림
- 디바이스 상태를 "연결 실패"로 표시

**위치 데이터 없음:**
- Simulator가 정지 상태일 때 처리
- 사용자에게 시뮬레이션 시작 안내

### 7.4 성능 최적화

**폴링 간격 조정:**
- 기본값: 5초
- 사용자 설정 가능 (1-60초)
- 너무 짧은 간격은 서버 부하 증가

**배치 처리:**
- 여러 디바이스의 위치를 한 번에 조회 (향후)
- Simulator API에 배치 조회 엔드포인트 추가 필요

---

## 8. 테스트 시나리오

### 8.1 기본 기능 테스트

**시나리오 1: Simulator 디바이스 등록**
1. 디바이스 등록 다이얼로그 열기
2. 위치 서비스 제공자로 "Simulator" 선택
3. Simulation ID 입력 (예: "default")
4. 폴링 간격 설정 (예: 5초)
5. 자동 시작 체크
6. 등록 완료
7. **검증**: Device 테이블에 `location_service_provider='simulator'` 저장 확인

**시나리오 2: 위치 데이터 자동 수집**
1. Simulator 디바이스 등록 (자동 시작 활성화)
2. Simulator에서 시뮬레이션 시작
3. 5초 후 첫 번째 위치 데이터 수집 확인
4. **검증**: 
   - `location_logs` 테이블에 데이터 저장 확인
   - `is_simulation=true` 확인
   - 대시보드에 위치 표시 확인

**시나리오 3: 수동 위치 수집 제어**
1. Simulator 디바이스 등록
2. "위치 수집 시작" 버튼 클릭
3. 위치 데이터 수집 시작 확인
4. "일시정지" 버튼 클릭
5. 위치 데이터 수집 중지 확인
6. **검증**: 폴링 상태 변경 확인

### 8.2 통합 테스트

**시나리오 4: Geo-fencing 테스트**
1. Simulator 디바이스 등록
2. Geo-fence 설정 (반경 100m)
3. Simulator에서 Geo-fence 밖으로 이동 시뮬레이션
4. **검증**: Geo-fence 이탈 경보 발생 확인

**시나리오 5: AI 예측 테스트**
1. Simulator 디바이스 등록
2. 비정상적인 이동 패턴 시뮬레이션
3. **검증**: AI 위험 점수 증가 확인

**시나리오 6: 다중 디바이스 테스트**
1. 여러 Simulator 디바이스 등록
2. 각각 다른 Simulation ID 사용
3. **검증**: 각 디바이스별로 독립적인 위치 수집 확인

### 8.3 에러 처리 테스트

**시나리오 7: Simulator 연결 실패**
1. Simulator 서버 중지
2. Simulator 디바이스 등록
3. **검증**: 
   - 에러 로그 확인
   - 사용자에게 연결 실패 알림
   - 재시도 로직 동작 확인

**시나리오 8: Simulator 시뮬레이션 정지**
1. Simulator 디바이스 등록 및 위치 수집 시작
2. Simulator에서 시뮬레이션 정지
3. **검증**: 
   - 위치 데이터 수집 중지
   - 사용자에게 시뮬레이션 정지 상태 표시

---

## 9. API 설계

### 9.1 Simulator 위치 수집 제어 API

**POST `/api/simulator/start`**
- 특정 디바이스의 위치 수집 시작

**Request:**
```json
{
  "deviceId": "device-uuid"
}
```

**POST `/api/simulator/pause`**
- 특정 디바이스의 위치 수집 일시정지

**POST `/api/simulator/stop`**
- 특정 디바이스의 위치 수집 중지

**GET `/api/simulator/status?deviceId={deviceId}`**
- 특정 디바이스의 위치 수집 상태 조회

**Response:**
```json
{
  "success": true,
  "data": {
    "deviceId": "device-uuid",
    "isPolling": true,
    "lastPollTime": "2025-01-15T10:30:00Z",
    "simulatorStatus": "playing",
    "error": null
  }
}
```

### 9.2 디바이스 API 확장

**POST `/api/devices` (수정)**
- `locationServiceProvider` 필드 추가
- `simulatorConfig` 필드 추가

**Request:**
```json
{
  "patientId": "patient-uuid",
  "deviceId": "simulator-device-001",
  "deviceType": "GPS",
  "locationServiceProvider": "simulator",
  "simulatorConfig": {
    "simulationId": "default",
    "pollingInterval": 5,
    "autoStart": true,
    "batteryLevel": 100
  }
}
```

---

## 10. 파일 구조

### 10.1 신규 파일

```
src/lib/location/services/
├── adapters/
│   └── simulator-adapter.ts (신규)
│
src/lib/simulator/
├── location-collector.ts (신규)
├── polling-service.ts (신규)
└── types.ts (신규)

src/app/api/simulator/
├── start/route.ts (신규)
├── pause/route.ts (신규)
├── stop/route.ts (신규)
└── status/route.ts (신규)

src/components/settings/
└── simulator-settings.tsx (신규)
```

### 10.2 수정 파일

```
src/lib/location/
├── types.ts (Device 타입 확장)
└── services/
    ├── location-service.interface.ts (LocationServiceProvider 타입 확장)
    ├── location-processor.ts (SimulatorAdapter 등록)
    └── location-service-config.ts (Simulator 설정 추가)

src/app/api/devices/
└── route.ts (locationServiceProvider, simulatorConfig 처리)

src/components/settings/
└── device-settings.tsx (Simulator 설정 UI 추가)

supabase/migrations/
└── XXX_add_simulator_support.sql (신규)
```

---

## 11. 환경 변수

### 11.1 추가 환경 변수

```env
# Simulator 설정
SIMULATOR_API_URL=http://localhost:3000/api/simulation
SIMULATOR_POLLING_INTERVAL=5  # 기본 폴링 간격 (초)
SIMULATOR_MAX_RETRIES=3       # 최대 재시도 횟수
SIMULATOR_RETRY_DELAY=1000    # 재시도 지연 (밀리초)
```

---

## 12. 주의사항 및 제한사항

### 12.1 주의사항

1. **Simulator 가용성**
   - Simulator 서버가 실행 중이어야 함
   - 연결 실패 시 적절한 에러 처리 필요

2. **폴링 부하**
   - 많은 디바이스에서 짧은 폴링 간격 사용 시 서버 부하 증가
   - 폴링 간격 최소값 제한 권장 (예: 1초)

3. **시뮬레이션 데이터 표시**
   - 모든 Simulator 데이터는 `isSimulation=true`로 저장
   - 대시보드에서 시뮬레이션 데이터 구분 표시 필요

4. **다중 서버 환경**
   - Redis Lock을 사용하여 중복 폴링 방지
   - 폴링 상태를 Redis에 저장

### 12.2 제한사항

1. **단일 Simulation ID**
   - 현재 Simulator는 단일 시뮬레이션만 지원 (`id=default`)
   - 다중 시뮬레이션 지원은 Simulator API 개선 후 가능

2. **메모리 기반 저장소**
   - Simulator API는 메모리 기반으로 서버 재시작 시 데이터 손실
   - 프로덕션 환경에서는 Redis 등 영구 저장소 사용 권장

3. **실시간성**
   - 폴링 기반이므로 완전한 실시간은 아님
   - 폴링 간격에 따라 지연 발생 (최소 1초)

---

## 13. 향후 개선 사항

### 13.1 Phase 2 기능

- [ ] WebSocket을 통한 실시간 위치 스트리밍
- [ ] Server-Sent Events (SSE) 지원
- [ ] 다중 시뮬레이션 지원
- [ ] 배치 위치 조회 (여러 디바이스 한 번에)
- [ ] Simulator 상태 모니터링 대시보드

### 13.2 Phase 3 기능

- [ ] 시뮬레이션 시나리오 템플릿
- [ ] 자동 시나리오 재생
- [ ] 위치 데이터 재생 (히스토리 기반)
- [ ] 시뮬레이션 성능 메트릭 수집

---

## 14. 결론

### 14.1 구현 우선순위

**High Priority:**
1. SimulatorAdapter 구현
2. Device 타입 및 스키마 확장
3. 기본 폴링 서비스 구현
4. 디바이스 설정 UI 확장

**Medium Priority:**
1. Simulator 제어 API
2. 상태 모니터링
3. 에러 처리 개선

**Low Priority:**
1. WebSocket 스트리밍
2. 다중 시뮬레이션 지원
3. 고급 시나리오 기능

### 14.2 예상 개발 기간

- **Phase 1 (기본 통합)**: 1주
- **Phase 2 (백그라운드 서비스)**: 1주
- **Phase 3 (UI 구현)**: 1주
- **총 예상 기간**: 3주

### 14.3 리스크 및 대응 방안

**리스크:**
- Simulator API 변경 시 호환성 문제
- 폴링 서비스의 안정성 문제
- 다중 서버 환경에서의 상태 동기화

**대응 방안:**
- SimulatorAdapter를 통한 추상화로 API 변경 영향 최소화
- Redis를 통한 상태 관리 및 Lock 메커니즘
- 충분한 테스트 및 모니터링

---

---

## 문서 정보

**문서 버전:** 1.0  
**작성일:** 2025년 1월  
**최종 수정일:** 2025년 1월  
**작성자:** CareLink 개발팀  
**상태:** 초기 설계 문서 (참고용) - 구현 완료

> **⚠️ 중요**: 이 문서는 초기 설계 및 검토 문서입니다. 현재 구현 상태 및 사용 방법은 [시뮬레이터 기능 가이드](./SIMULATOR_FEATURE_GUIDE.md)를 참조하세요.

