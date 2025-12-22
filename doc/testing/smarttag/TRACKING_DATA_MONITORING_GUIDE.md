# 환자 트래킹 데이터 모니터링 및 관리 가이드

## 개요

이 가이드는 `tracking-map`에서 시뮬레이션 데이터를 사용할 때 데이터베이스를 경유하는 현재 구조에서, 관리하는 환자의 트래킹 데이터를 효과적으로 모니터링하고 관리하는 방안을 제시합니다.

## 현재 상황 분석

### 현재 아키텍처

```
시뮬레이션 데이터 생성 → API 호출 → 데이터베이스 저장 (location_logs)
                                    ↓
                            is_simulation 플래그로 구분
                                    ↓
                            tracking-map에서 조회 (includeSimulation: true)
```

### 현재 문제점

1. **데이터 혼재**
   - 시뮬레이션 데이터와 실제 데이터가 동일한 테이블에 저장
   - `is_simulation` 플래그로만 구분되어 쿼리 복잡도 증가

2. **모니터링 어려움**
   - 실제 데이터와 시뮬레이션 데이터를 구분하여 모니터링하기 어려움
   - 통계 및 분석 시 필터링 필요

3. **성능 이슈**
   - 모든 데이터를 한 테이블에서 조회하여 성능 저하 가능
   - 시뮬레이션 데이터가 많아질수록 실제 데이터 조회 성능 영향

4. **데이터 관리 복잡도**
   - 시뮬레이션 데이터 정리 정책 부재
   - 데이터 수명 주기 관리 어려움

## 제안 방안

### 1. 데이터 분리 전략

#### 1.1 별도 테이블 분리 (권장: 장기)

**개요:**
- 시뮬레이션 데이터 전용 테이블(`location_logs_simulation`) 생성
- 실제 데이터는 기존 `location_logs`에만 저장

**구현 방법:**

```sql
-- 시뮬레이션 데이터 전용 테이블 생성
CREATE TABLE location_logs_simulation (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  device_id UUID NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  altitude DOUBLE PRECISION,
  accuracy DOUBLE PRECISION,
  speed DOUBLE PRECISION,
  heading DOUBLE PRECISION,
  battery_level INTEGER NOT NULL CHECK (battery_level >= 0 AND battery_level <= 100),
  signal_strength INTEGER,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  simulation_id VARCHAR(255) -- 시뮬레이션 세션 ID
);

-- 인덱스 생성
CREATE INDEX idx_location_logs_simulation_patient_id 
ON location_logs_simulation(patient_id);
CREATE INDEX idx_location_logs_simulation_device_id 
ON location_logs_simulation(device_id);
CREATE INDEX idx_location_logs_simulation_timestamp 
ON location_logs_simulation(timestamp DESC);
CREATE INDEX idx_location_logs_simulation_simulation_id 
ON location_logs_simulation(simulation_id);
```

**장점:**
- 완전한 데이터 분리로 관리 용이
- 쿼리 단순화 및 성능 향상
- 실제 데이터와 시뮬레이션 데이터 독립적 관리

**단점:**
- 데이터베이스 스키마 변경 필요
- 마이그레이션 작업 필요
- 코드 수정 범위 큼

**구현 우선순위:** 낮음 (장기 계획)

---

#### 1.2 데이터베이스 뷰 생성 (권장: 단기)

**개요:**
- 실제 데이터와 시뮬레이션 데이터를 구분하는 뷰 생성
- 기존 테이블 구조 유지하면서 논리적 분리

**구현 방법:**

```sql
-- 실제 데이터만 조회하는 뷰
CREATE OR REPLACE VIEW location_logs_real AS
SELECT 
  id,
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
  created_at
FROM location_logs
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터만 조회하는 뷰
CREATE OR REPLACE VIEW location_logs_simulation AS
SELECT 
  id,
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
  created_at
FROM location_logs
WHERE is_simulation = TRUE;

-- 통합 통계 뷰
CREATE OR REPLACE VIEW location_logs_statistics AS
SELECT 
  patient_id,
  device_id,
  COUNT(*) FILTER (WHERE is_simulation = FALSE) as real_count,
  COUNT(*) FILTER (WHERE is_simulation = TRUE) as simulation_count,
  MAX(timestamp) FILTER (WHERE is_simulation = FALSE) as latest_real_timestamp,
  MAX(timestamp) FILTER (WHERE is_simulation = TRUE) as latest_simulation_timestamp
FROM location_logs
GROUP BY patient_id, device_id;
```

**장점:**
- 기존 구조 유지하면서 논리적 분리
- 쿼리 단순화
- 자동 필터링

**단점:**
- 뷰는 인덱스 활용에 제한이 있을 수 있음
- 성능이 직접 쿼리보다 약간 느릴 수 있음

**구현 우선순위:** 높음 (즉시 구현 가능)

---

### 2. 캐싱 및 인메모리 전략

#### 2.1 시뮬레이션 데이터 인메모리 저장

**개요:**
- 시뮬레이션 데이터는 Redis나 인메모리 캐시에만 저장
- 데이터베이스에는 저장하지 않거나 선택적으로 저장

**구현 방법:**

```typescript
// 시뮬레이션 데이터는 Redis에 저장
import Redis from 'ioredis';

const redis = new Redis(process.env.REDIS_URL);

async function saveSimulationData(smartTagData: SmartTagData) {
  const key = `simulation:${smartTagData.deviceId}:${Date.now()}`;
  await redis.setex(key, 3600 * 24, JSON.stringify(smartTagData)); // 24시간 TTL
  
  // 필요시에만 DB에도 저장 (옵션)
  if (process.env.SAVE_SIMULATION_TO_DB === 'true') {
    await saveLocationData(smartTagData);
  }
}

async function getSimulationData(deviceId: string, limit: number = 100) {
  const keys = await redis.keys(`simulation:${deviceId}:*`);
  const data = await Promise.all(
    keys.slice(0, limit).map(key => redis.get(key))
  );
  return data.map(d => JSON.parse(d)).filter(Boolean);
}
```

**장점:**
- 빠른 조회 성능
- 데이터베이스 부하 감소
- 시뮬레이션 데이터 자동 만료

**단점:**
- 서버 재시작 시 데이터 손실
- 영구 저장이 필요한 경우 별도 처리 필요

**구현 우선순위:** 중간 (성능 최적화 필요 시)

---

#### 2.2 실시간 스트리밍

**개요:**
- WebSocket 또는 Server-Sent Events(SSE)를 통한 실시간 데이터 전송
- 데이터베이스 저장은 선택적으로만 수행

**구현 방법:**

```typescript
// WebSocket을 통한 실시간 시뮬레이션 데이터 전송
import { Server } from 'socket.io';

const io = new Server(server);

io.on('connection', (socket) => {
  socket.on('subscribe:simulation', (deviceId: string) => {
    socket.join(`simulation:${deviceId}`);
  });
});

// 시뮬레이션 데이터 수신 시
async function handleSimulationData(smartTagData: SmartTagData) {
  // 실시간 전송
  io.to(`simulation:${smartTagData.deviceId}`).emit('location', smartTagData);
  
  // 선택적 DB 저장
  if (shouldSaveToDB()) {
    await saveLocationData(smartTagData);
  }
}
```

**장점:**
- 실시간 모니터링 가능
- 데이터베이스 부하 최소화
- 낮은 지연시간

**단점:**
- 연결 관리 필요
- 서버 리소스 사용

**구현 우선순위:** 중간 (실시간 모니터링 필요 시)

---

### 3. 모니터링 대시보드 개선

#### 3.1 데이터 소스별 탭 분리

**개요:**
- `tracking-map` 페이지에 "실제 데이터"와 "시뮬레이션 데이터" 탭 분리
- 각각 독립적으로 모니터링

**구현 방법:**

```typescript
// tracking-map/page.tsx 수정
const [activeTab, setActiveTab] = useState<'real' | 'simulation' | 'all'>('real');

const fetchLocationData = async () => {
  const params = new URLSearchParams({
    limit: '1000',
    includeSimulation: activeTab === 'simulation' || activeTab === 'all' ? 'true' : 'false',
    dataSource: activeTab, // 'real' | 'simulation' | 'all'
  });
  
  // API 호출...
};
```

**UI 구성:**
```
[실제 데이터] [시뮬레이션 데이터] [전체]
```

**장점:**
- 명확한 데이터 구분
- 사용자 혼동 방지
- 독립적인 모니터링

**구현 우선순위:** 높음 (즉시 구현 가능)

---

#### 3.2 시각적 구분 강화

**개요:**
- 시뮬레이션 데이터는 다른 색상/아이콘으로 표시
- 필터 옵션 제공

**구현 방법:**

```typescript
// MapView 컴포넌트 수정
<MapView
  location={latestLocation}
  locations={locationData}
  markerOptions={{
    real: { color: 'blue', icon: 'pin' },
    simulation: { color: 'orange', icon: 'test-tube' }
  }}
  showSimulation={showSimulation}
/>
```

**필터 옵션:**
- ✅ 실제 데이터만 표시
- ✅ 시뮬레이션 데이터만 표시
- ✅ 전체 표시
- ✅ 시뮬레이션 데이터 강조 표시

**장점:**
- 직관적인 데이터 구분
- 사용자 경험 향상

**구현 우선순위:** 높음 (즉시 구현 가능)

---

#### 3.3 통계 대시보드

**개요:**
- 실제/시뮬레이션 데이터 통계 표시
- 데이터 품질 지표 제공

**구현 방법:**

```typescript
// 통계 카드 컴포넌트
<Card>
  <CardHeader>
    <CardTitle>데이터 통계</CardTitle>
  </CardHeader>
  <CardContent>
    <div className="grid grid-cols-4 gap-4">
      <StatCard
        title="실제 데이터"
        value={realDataCount}
        trend={realDataTrend}
      />
      <StatCard
        title="시뮬레이션 데이터"
        value={simulationDataCount}
        trend={simulationDataTrend}
      />
      <StatCard
        title="최신 실제 위치"
        value={latestRealLocation?.timestamp}
      />
      <StatCard
        title="데이터 품질"
        value={dataQualityScore}
      />
    </div>
  </CardContent>
</Card>
```

**표시 정보:**
- 실제 데이터 개수 / 시뮬레이션 데이터 개수
- 최신 업데이트 시간 (각각)
- 데이터 수집 주기
- 정확도 분포
- 배터리 레벨 추이

**장점:**
- 한눈에 데이터 상태 파악
- 데이터 품질 모니터링

**구현 우선순위:** 중간 (모니터링 강화 필요 시)

---

### 4. 데이터 수명 주기 관리

#### 4.1 자동 정리 정책

**개요:**
- 시뮬레이션 데이터 자동 삭제 정책 구현
- 실제 데이터는 장기 보관

**구현 방법:**

```sql
-- 시뮬레이션 데이터 자동 정리 함수
CREATE OR REPLACE FUNCTION cleanup_simulation_data()
RETURNS void AS $$
BEGIN
  -- 7일 이상 된 시뮬레이션 데이터 삭제
  DELETE FROM location_logs
  WHERE is_simulation = TRUE
    AND created_at < NOW() - INTERVAL '7 days';
    
  RAISE NOTICE 'Deleted simulation data older than 7 days';
END;
$$ LANGUAGE plpgsql;

-- 스케줄러 설정 (pg_cron 사용)
SELECT cron.schedule(
  'cleanup-simulation-data',
  '0 2 * * *', -- 매일 오전 2시
  $$SELECT cleanup_simulation_data()$$
);
```

**또는 TypeScript 스크립트:**

```typescript
// scripts/cleanup-simulation-data.ts
async function cleanupSimulationData() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 7); // 7일 전
  
  const { data, error } = await supabase
    .from('location_logs')
    .delete()
    .eq('is_simulation', true)
    .lt('created_at', cutoffDate.toISOString());
    
  console.log(`Deleted ${data?.length || 0} simulation records`);
}
```

**정리 정책:**
- 시뮬레이션 데이터: 7일 후 자동 삭제
- 실제 데이터: 보관 기간 설정 가능 (예: 1년)
- 아카이브: 오래된 데이터는 별도 테이블로 이동

**장점:**
- 데이터베이스 용량 관리
- 성능 유지
- 자동화된 관리

**구현 우선순위:** 높음 (데이터 관리 필수)

---

#### 4.2 아카이빙 전략

**개요:**
- 오래된 시뮬레이션 데이터를 별도 아카이브 테이블로 이동
- 필요 시에만 조회

**구현 방법:**

```sql
-- 아카이브 테이블 생성
CREATE TABLE location_logs_simulation_archive (
  LIKE location_logs INCLUDING ALL
);

-- 아카이브 함수
CREATE OR REPLACE FUNCTION archive_simulation_data()
RETURNS void AS $$
BEGIN
  -- 30일 이상 된 시뮬레이션 데이터를 아카이브로 이동
  INSERT INTO location_logs_simulation_archive
  SELECT * FROM location_logs
  WHERE is_simulation = TRUE
    AND created_at < NOW() - INTERVAL '30 days';
    
  -- 이동 후 원본 삭제
  DELETE FROM location_logs
  WHERE is_simulation = TRUE
    AND created_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;
```

**장점:**
- 운영 테이블 최적화
- 데이터 보존
- 필요 시 복구 가능

**구현 우선순위:** 낮음 (장기 보관 필요 시)

---

### 5. API 레벨 분리

#### 5.1 별도 엔드포인트

**개요:**
- 실제 데이터와 시뮬레이션 데이터를 위한 별도 API 엔드포인트

**구현 방법:**

```typescript
// app/api/location/device/[deviceId]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  const { deviceId } = await params;
  const searchParams = request.nextUrl.searchParams;
  const dataSource = searchParams.get('dataSource') || 'real'; // 'real' | 'simulation' | 'all'
  
  const includeSimulation = dataSource === 'simulation' || dataSource === 'all';
  
  // 데이터 조회...
}

// app/api/location/simulation/[deviceId]/route.ts (새 파일)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  // 시뮬레이션 데이터만 조회
  const logs = await findLocationLogsByPatientId(
    patientId, 
    limit, 
    offset, 
    true // includeSimulation
  );
  
  return NextResponse.json({ 
    locations: logs.filter(l => l.isSimulation),
    count: logs.filter(l => l.isSimulation).length 
  });
}
```

**API 구조:**
- `/api/location/device/[deviceId]` - 실제 데이터 (기본)
- `/api/location/simulation/[deviceId]` - 시뮬레이션 데이터
- `/api/location/device/[deviceId]?dataSource=all` - 전체 데이터

**장점:**
- 명확한 API 분리
- 권한 관리 용이
- 클라이언트 코드 단순화

**구현 우선순위:** 중간 (API 구조 개선 필요 시)

---

#### 5.2 쿼리 파라미터 강화

**개요:**
- 기존 API에 데이터 소스 필터링 파라미터 추가

**구현 방법:**

```typescript
// API 라우트 수정
const searchParams = request.nextUrl.searchParams;
const dataSource = searchParams.get('dataSource') || 'real';

let includeSimulation = false;
if (dataSource === 'simulation') {
  includeSimulation = true;
  // 시뮬레이션 데이터만 반환
} else if (dataSource === 'all') {
  includeSimulation = true;
  // 전체 데이터 반환
} else {
  // 실제 데이터만 반환 (기본)
  includeSimulation = false;
}
```

**파라미터:**
- `dataSource`: `'real'` | `'simulation'` | `'all'` (기본값: `'real'`)
- `includeSimulation`: `'true'` | `'false'` (하위 호환성)

**장점:**
- 유연한 데이터 조회
- 하위 호환성 유지

**구현 우선순위:** 높음 (즉시 구현 가능)

---

### 6. 성능 최적화

#### 6.1 인덱스 최적화

**개요:**
- `is_simulation` 플래그를 포함한 복합 인덱스 최적화

**구현 방법:**

```sql
-- 기존 인덱스 확인
SELECT 
  indexname, 
  indexdef 
FROM pg_indexes 
WHERE tablename = 'location_logs';

-- 복합 인덱스 최적화
CREATE INDEX IF NOT EXISTS idx_location_logs_patient_simulation_timestamp 
ON location_logs(patient_id, is_simulation, timestamp DESC);

-- 실제 데이터만 조회 시 최적화
CREATE INDEX IF NOT EXISTS idx_location_logs_real_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터만 조회 시 최적화
CREATE INDEX IF NOT EXISTS idx_location_logs_simulation_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = TRUE;
```

**장점:**
- 쿼리 성능 향상
- 부분 인덱스로 저장 공간 절약

**구현 우선순위:** 높음 (성능 개선 필수)

---

#### 6.2 읽기 전용 복제본

**개요:**
- 시뮬레이션 데이터 조회는 읽기 전용 복제본 사용
- 운영 데이터베이스 부하 감소

**구현 방법:**

```typescript
// 읽기 전용 Supabase 클라이언트
const supabaseReadOnly = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_READONLY_URL,
  process.env.NEXT_PUBLIC_SUPABASE_READONLY_KEY
);

async function findSimulationData(patientId: string) {
  // 읽기 전용 복제본 사용
  const { data } = await supabaseReadOnly
    .from('location_logs')
    .select('*')
    .eq('patient_id', patientId)
    .eq('is_simulation', true)
    .order('timestamp', { ascending: false });
    
  return data;
}
```

**장점:**
- 운영 데이터베이스 부하 감소
- 읽기 성능 향상

**단점:**
- 인프라 비용 증가
- 복제 지연 가능

**구현 우선순위:** 낮음 (대규모 트래픽 시)

---

### 7. 데이터 검증 및 품질 관리

#### 7.1 데이터 품질 체크

**개요:**
- 시뮬레이션 데이터 패턴 자동 감지
- 이상치 및 오분류 데이터 검출

**구현 방법:**

```typescript
// 데이터 품질 검증 함수
function validateDataQuality(location: LocationLog): {
  isSimulation: boolean;
  confidence: number;
  reasons: string[];
} {
  const reasons: string[] = [];
  let simulationScore = 0;
  
  // 정확도가 일정한 경우 (10-15m)
  if (location.accuracy >= 10 && location.accuracy <= 15) {
    simulationScore += 0.3;
    reasons.push('정확도가 일정함 (10-15m)');
  }
  
  // 특정 좌표 범위 (포항, 서울시청)
  const isKnownSimulationLocation = 
    (location.latitude >= 36.03 && location.latitude <= 36.04 &&
     location.longitude >= 129.36 && location.longitude <= 129.37) ||
    (location.latitude >= 37.5565 && location.latitude <= 37.5765 &&
     location.longitude >= 126.968 && location.longitude <= 126.988);
     
  if (isKnownSimulationLocation) {
    simulationScore += 0.5;
    reasons.push('알려진 시뮬레이션 좌표 범위');
  }
  
  // 배터리 레벨이 선형 감소하는 경우
  // (이전 데이터와 비교하여 패턴 분석)
  
  return {
    isSimulation: simulationScore > 0.5,
    confidence: simulationScore,
    reasons
  };
}
```

**장점:**
- 데이터 신뢰성 향상
- 자동 분류 및 플래깅

**구현 우선순위:** 중간 (데이터 품질 관리 필요 시)

---

#### 7.2 알림 시스템

**개요:**
- 시뮬레이션 데이터가 실제 데이터로 오인되는 경우 알림
- 데이터 소스 변경 감지

**구현 방법:**

```typescript
// 알림 함수
async function checkDataAnomaly(patientId: string) {
  const latestLocation = await findLatestLocationByPatientId(patientId, false);
  const latestSimulation = await findLatestLocationByPatientId(patientId, true);
  
  // 시뮬레이션 데이터가 실제 데이터보다 최신인 경우
  if (latestSimulation && latestLocation) {
    if (latestSimulation.timestamp > latestLocation.timestamp) {
      await sendAlert({
        type: 'data_anomaly',
        message: '시뮬레이션 데이터가 실제 데이터보다 최신입니다',
        patientId,
        latestReal: latestLocation.timestamp,
        latestSimulation: latestSimulation.timestamp
      });
    }
  }
  
  // 데이터 소스 변경 감지
  const recentData = await findLocationLogsByPatientId(patientId, 10, 0, true);
  const hasMixedData = recentData.some(d => d.isSimulation) && 
                       recentData.some(d => !d.isSimulation);
  
  if (hasMixedData) {
    await sendAlert({
      type: 'mixed_data_source',
      message: '실제 데이터와 시뮬레이션 데이터가 혼재되어 있습니다',
      patientId
    });
  }
}
```

**장점:**
- 문제 조기 발견
- 데이터 무결성 보장

**구현 우선순위:** 중간 (모니터링 강화 필요 시)

---

## 구현 우선순위 및 로드맵

### 단기 (1-2주)

**즉시 구현 가능한 개선사항:**

1. ✅ **데이터베이스 뷰 생성**
   - `location_logs_real` 뷰 생성
   - `location_logs_simulation` 뷰 생성
   - `location_logs_statistics` 뷰 생성

2. ✅ **모니터링 대시보드 개선**
   - 데이터 소스별 탭 분리
   - 시각적 구분 강화 (색상/아이콘)
   - 필터 옵션 추가

3. ✅ **API 쿼리 파라미터 강화**
   - `dataSource` 파라미터 추가
   - 기본값을 `'real'`로 설정

4. ✅ **인덱스 최적화**
   - 복합 인덱스 추가
   - 부분 인덱스 생성

### 중기 (1-2개월)

**성능 및 관리 개선:**

1. ⚙️ **자동 정리 정책 구현**
   - 시뮬레이션 데이터 자동 삭제 (7일)
   - 스케줄러 설정

2. ⚙️ **통계 대시보드 추가**
   - 데이터 통계 카드
   - 데이터 품질 지표
   - 추이 그래프

3. ⚙️ **데이터 품질 검증**
   - 자동 패턴 감지
   - 이상치 검출

4. ⚙️ **별도 API 엔드포인트**
   - `/api/location/simulation/[deviceId]` 생성
   - 권한 관리 강화

### 장기 (3개월 이상)

**아키텍처 개선:**

1. 🔄 **별도 테이블 분리 검토**
   - `location_logs_simulation` 테이블 생성
   - 마이그레이션 계획 수립

2. 🔄 **캐싱 전략 도입**
   - Redis를 통한 인메모리 저장
   - 실시간 스트리밍 (WebSocket/SSE)

3. 🔄 **읽기 전용 복제본**
   - 대규모 트래픽 대응
   - 성능 최적화

4. 🔄 **아카이빙 시스템**
   - 오래된 데이터 아카이브
   - 데이터 보존 정책

---

## 구현 가이드

### 1단계: 데이터베이스 뷰 생성

**파일:** `supabase/migrations/007_create_location_logs_views.sql`

```sql
-- 실제 데이터 뷰
CREATE OR REPLACE VIEW location_logs_real AS
SELECT * FROM location_logs
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터 뷰
CREATE OR REPLACE VIEW location_logs_simulation AS
SELECT * FROM location_logs
WHERE is_simulation = TRUE;

-- 통계 뷰
CREATE OR REPLACE VIEW location_logs_statistics AS
SELECT 
  patient_id,
  device_id,
  COUNT(*) FILTER (WHERE is_simulation = FALSE) as real_count,
  COUNT(*) FILTER (WHERE is_simulation = TRUE) as simulation_count,
  MAX(timestamp) FILTER (WHERE is_simulation = FALSE) as latest_real_timestamp,
  MAX(timestamp) FILTER (WHERE is_simulation = TRUE) as latest_simulation_timestamp
FROM location_logs
GROUP BY patient_id, device_id;
```

**실행 방법:**
```bash
# Supabase Dashboard → SQL Editor에서 실행
# 또는
supabase migration up
```

---

### 2단계: API 수정

**파일:** `src/app/api/location/device/[deviceId]/route.ts`

```typescript
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ deviceId: string }> }
) {
  try {
    const { deviceId } = await params;
    const searchParams = request.nextUrl.searchParams;
    
    // 데이터 소스 파라미터 추가
    const dataSource = searchParams.get('dataSource') || 'real';
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);
    
    // 하위 호환성을 위한 includeSimulation 파라미터
    const includeSimulationParam = searchParams.get('includeSimulation');
    let includeSimulation = false;
    
    if (dataSource === 'simulation') {
      includeSimulation = true;
    } else if (dataSource === 'all') {
      includeSimulation = true;
    } else if (includeSimulationParam === 'true') {
      includeSimulation = true;
    }
    
    const device = await findDeviceByDeviceId(deviceId);
    if (!device) {
      return NextResponse.json({ error: 'Device not found' }, { status: 404 });
    }
    
    let logs = await findLocationLogsByPatientId(
      device.patientId, 
      limit, 
      offset, 
      includeSimulation
    );
    
    // dataSource가 'simulation'이면 시뮬레이션만, 'real'이면 실제만 필터링
    if (dataSource === 'simulation') {
      logs = logs.filter(log => log.isSimulation);
    } else if (dataSource === 'real') {
      logs = logs.filter(log => !log.isSimulation);
    }
    
    return NextResponse.json({
      locations: logs,
      count: logs.length,
      dataSource,
      device: {
        id: device.id,
        deviceId: device.deviceId,
        patientId: device.patientId,
      },
    });
  } catch (error) {
    // 에러 처리...
  }
}
```

---

### 3단계: 프론트엔드 개선

**파일:** `src/app/tracking-map/page.tsx`

```typescript
// 탭 상태 추가
const [activeTab, setActiveTab] = useState<'real' | 'simulation' | 'all'>('real');

// 위치 데이터 조회 함수 수정
const fetchLocationData = async () => {
  // ... 기존 코드 ...
  
  const params = new URLSearchParams({
    limit: '1000',
    dataSource: activeTab, // 'real' | 'simulation' | 'all'
  });
  
  // ... 나머지 코드 ...
};

// UI에 탭 추가
<div className="flex gap-2 mb-4">
  <Button
    variant={activeTab === 'real' ? 'default' : 'outline'}
    onClick={() => setActiveTab('real')}
  >
    실제 데이터
  </Button>
  <Button
    variant={activeTab === 'simulation' ? 'default' : 'outline'}
    onClick={() => setActiveTab('simulation')}
  >
    시뮬레이션 데이터
  </Button>
  <Button
    variant={activeTab === 'all' ? 'default' : 'outline'}
    onClick={() => setActiveTab('all')}
  >
    전체
  </Button>
</div>
```

---

### 4단계: 인덱스 최적화

**파일:** `supabase/migrations/008_optimize_location_logs_indexes.sql`

```sql
-- 복합 인덱스
CREATE INDEX IF NOT EXISTS idx_location_logs_patient_simulation_timestamp 
ON location_logs(patient_id, is_simulation, timestamp DESC);

-- 실제 데이터 전용 부분 인덱스
CREATE INDEX IF NOT EXISTS idx_location_logs_real_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = FALSE;

-- 시뮬레이션 데이터 전용 부분 인덱스
CREATE INDEX IF NOT EXISTS idx_location_logs_simulation_patient_timestamp 
ON location_logs(patient_id, timestamp DESC) 
WHERE is_simulation = TRUE;
```

---

### 5단계: 자동 정리 정책

**파일:** `supabase/migrations/009_auto_cleanup_simulation_data.sql`

```sql
-- 정리 함수 생성
CREATE OR REPLACE FUNCTION cleanup_simulation_data()
RETRNS void AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM location_logs
  WHERE is_simulation = TRUE
    AND created_at < NOW() - INTERVAL '7 days';
    
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RAISE NOTICE 'Deleted % simulation records older than 7 days', deleted_count;
END;
$$ LANGUAGE plpgsql;

-- pg_cron이 설치되어 있다면 스케줄러 설정
-- SELECT cron.schedule(
--   'cleanup-simulation-data',
--   '0 2 * * *',
--   $$SELECT cleanup_simulation_data()$$
-- );
```

**또는 TypeScript 스크립트:**

**파일:** `scripts/cleanup-simulation-data.ts`

```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function cleanupSimulationData() {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - 7);
  
  const { data, error } = await supabase
    .from('location_logs')
    .delete()
    .eq('is_simulation', true)
    .lt('created_at', cutoffDate.toISOString());
    
  if (error) {
    console.error('Error cleaning up simulation data:', error);
    return;
  }
  
  console.log(`Successfully deleted simulation data older than 7 days`);
}

// cron job으로 실행하거나 수동 실행
cleanupSimulationData();
```

---

## 체크리스트

### 단기 구현 체크리스트

- [ ] 데이터베이스 뷰 생성 (`location_logs_real`, `location_logs_simulation`)
- [ ] 통계 뷰 생성 (`location_logs_statistics`)
- [ ] API에 `dataSource` 파라미터 추가
- [ ] 프론트엔드에 탭 분리 UI 추가
- [ ] 시각적 구분 강화 (색상/아이콘)
- [ ] 필터 옵션 구현
- [ ] 인덱스 최적화 (복합 인덱스, 부분 인덱스)

### 중기 구현 체크리스트

- [ ] 자동 정리 정책 구현
- [ ] 스케줄러 설정 (또는 cron job)
- [ ] 통계 대시보드 컴포넌트 추가
- [ ] 데이터 품질 검증 함수 구현
- [ ] 알림 시스템 구현
- [ ] 별도 API 엔드포인트 생성 (`/api/location/simulation/[deviceId]`)

### 장기 구현 체크리스트

- [ ] 별도 테이블 분리 검토 및 계획 수립
- [ ] Redis 캐싱 전략 도입
- [ ] WebSocket/SSE 실시간 스트리밍 구현
- [ ] 읽기 전용 복제본 설정
- [ ] 아카이빙 시스템 구축

---

## 모니터링 지표

### 추적해야 할 지표

1. **데이터 분포**
   - 실제 데이터 vs 시뮬레이션 데이터 비율
   - 시간대별 데이터 생성 추이

2. **성능 지표**
   - 쿼리 응답 시간
   - 데이터베이스 부하
   - 인덱스 사용률

3. **데이터 품질**
   - 오분류된 데이터 비율
   - 이상치 감지율
   - 데이터 정확도

4. **사용자 행동**
   - 실제 데이터 vs 시뮬레이션 데이터 조회 비율
   - 필터 사용 패턴

---

## 주의사항

### 데이터 손실 방지

1. **백업 필수**
   - 마이그레이션 전 반드시 백업
   - 정기적인 데이터베이스 백업

2. **테스트 환경에서 먼저 검증**
   - 프로덕션 적용 전 테스트 환경에서 충분히 검증
   - 롤백 계획 수립

3. **점진적 적용**
   - 한 번에 모든 변경사항 적용하지 말고 단계적으로 적용
   - 각 단계마다 모니터링 및 검증

### 성능 고려사항

1. **인덱스 관리**
   - 인덱스가 너무 많으면 쓰기 성능 저하
   - 필요한 인덱스만 생성

2. **쿼리 최적화**
   - 뷰 사용 시 성능 확인
   - EXPLAIN ANALYZE로 쿼리 계획 확인

3. **데이터 양 관리**
   - 시뮬레이션 데이터 자동 정리로 데이터 양 관리
   - 오래된 데이터 아카이빙

---

## 관련 문서

- [시뮬레이션 데이터 관리](./simulation-data.md) - 시뮬레이션 데이터 관리 방법
- [is_simulation 플래그 구현](./is-simulation-implementation.md) - is_simulation 플래그 구현 가이드
- [데이터베이스 개요](../DATABASE_OVERVIEW.md) - 데이터베이스 구조
- [시뮬레이션 데이터 문제점](./simulation-data-problems.md) - 문제점 상세 설명

---

## 문의 및 지원

구현 중 문제가 발생하거나 추가 지원이 필요한 경우:
- 개발팀에 문의
- 이슈 트래커에 등록
- 문서 업데이트 제안

---

**문서 버전:** 1.0  
**최종 업데이트:** 2025년 1월  
**작성자:** CareLink 개발팀

