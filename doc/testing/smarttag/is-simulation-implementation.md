# is_simulation 플래그 구현 가이드

## 개요

`location_logs` 테이블에 `is_simulation` 컬럼을 추가하여 시뮬레이션 데이터와 실제 데이터를 명확히 구분할 수 있도록 구현했습니다.

## 구현 내용

### 1. 데이터베이스 마이그레이션

**파일:** `supabase/migrations/006_add_is_simulation_to_location_logs.sql`

**주요 내용:**
- `location_logs` 테이블에 `is_simulation` BOOLEAN 컬럼 추가 (기본값: FALSE)
- 기존 시뮬레이션 데이터 자동 마킹:
  - 포항 기본값 범위 (36.03-36.04, 129.36-129.37)
  - 서울시청 범위 (37.5565-37.5765, 126.968-126.988, accuracy 10-15m)
- 성능 최적화를 위한 인덱스 추가

**실행 방법:**
```sql
-- Supabase Dashboard → SQL Editor에서 실행
-- 또는 Supabase CLI 사용
supabase migration up
```

### 2. TypeScript 타입 수정

**파일:** `src/lib/location/types.ts`

**변경 사항:**
- `SmartTagData` 인터페이스에 `isSimulation?: boolean` 추가
- `LocationLog` 인터페이스에 `isSimulation?: boolean` 추가

### 3. 데이터베이스 함수 수정

**파일:** `src/lib/location/db-supabase.ts`

**변경 사항:**

#### `saveLocationData()`
- `is_simulation` 플래그를 데이터베이스에 저장
- `smartTagData.isSimulation ?? false` 사용 (기본값: false)

#### `findLocationLogsByPatientId()`
- `includeSimulation` 파라미터 추가 (기본값: false)
- 시뮬레이션 데이터 제외 조건 추가: `.eq('is_simulation', false)`

#### `findLatestLocationByPatientId()`
- 시뮬레이션 데이터를 제외하고 최신 위치만 조회
- `findLocationLogsByPatientId(patientId, 1, 0, false)` 호출

#### `findLocationLogsByDateRange()`
- `includeSimulation` 파라미터 추가 (기본값: false)
- 시뮬레이션 데이터 제외 조건 추가

### 4. API 라우트 수정

**파일:** `src/app/api/location/receive/route.ts`

**변경 사항:**
- 요청 본문에서 `isSimulation` 필드 받기
- `smartTagData.isSimulation = body.isSimulation ?? false` 설정

### 5. 트래킹 테스트 페이지 수정

**파일:** `src/app/tracking-test/page.tsx`

**변경 사항:**
- API 호출 시 `isSimulation: true` 명시적으로 전달
- 트래킹 테스트 페이지에서 생성된 모든 데이터는 시뮬레이션으로 표시

### 6. SmartThings 웹훅 수정

**파일:** `src/app/api/webhooks/smartthings/route.ts`

**변경 사항:**
- `isSimulation: false` 명시적으로 설정
- SmartThings 웹훅은 실제 데이터이므로 항상 false

## 사용 방법

### 시뮬레이션 데이터 저장

```typescript
const smartTagData: SmartTagData = {
  deviceId: 'RF7Y9B6RCFXAMB',
  location: {
    latitude: 36.0322,
    longitude: 129.365,
    timestamp: new Date(),
  },
  batteryLevel: 100,
  isSimulation: true, // 시뮬레이션 데이터 표시
};

await saveLocationData(smartTagData);
```

### 실제 데이터 저장

```typescript
const smartTagData: SmartTagData = {
  deviceId: 'RF7Y9B6RCFXAMB',
  location: {
    latitude: 36.095522,
    longitude: 129.330488,
    timestamp: new Date(),
  },
  batteryLevel: 85,
  isSimulation: false, // 또는 생략 (기본값: false)
};

await saveLocationData(smartTagData);
```

### 위치 데이터 조회

#### 실제 데이터만 조회 (기본값)

```typescript
// 시뮬레이션 데이터 제외
const locations = await findLocationLogsByPatientId(patientId, 100, 0, false);
const latestLocation = await findLatestLocationByPatientId(patientId);
```

#### 시뮬레이션 데이터 포함 조회

```typescript
// 시뮬레이션 데이터 포함
const allLocations = await findLocationLogsByPatientId(patientId, 100, 0, true);
```

## 마이그레이션 실행

### Supabase Dashboard

1. Supabase Dashboard 접속
2. SQL Editor 열기
3. `supabase/migrations/006_add_is_simulation_to_location_logs.sql` 파일 내용 복사
4. SQL Editor에 붙여넣기
5. 실행 버튼 클릭

### Supabase CLI

```bash
cd carelink
supabase migration up
```

## 기존 데이터 마킹

마이그레이션 실행 시 다음 조건에 해당하는 기존 데이터가 자동으로 `is_simulation = true`로 마킹됩니다:

1. **포항 기본값 범위:**
   - 위도: 36.03 ~ 36.04
   - 경도: 129.36 ~ 129.37
   - 최근 30일 이내 데이터

2. **서울시청 범위:**
   - 위도: 37.5565 ~ 37.5765
   - 경도: 126.968 ~ 126.988
   - 정확도: 10 ~ 15m
   - 최근 30일 이내 데이터

## 확인 방법

### 마이그레이션 후 확인

```sql
-- 시뮬레이션 데이터 개수 확인
SELECT COUNT(*) as simulation_count
FROM location_logs
WHERE is_simulation = TRUE;

-- 실제 데이터 개수 확인
SELECT COUNT(*) as real_count
FROM location_logs
WHERE is_simulation = FALSE;

-- 최신 위치 확인 (시뮬레이션 제외)
SELECT 
  latitude,
  longitude,
  timestamp,
  is_simulation
FROM location_logs
WHERE is_simulation = FALSE
ORDER BY timestamp DESC
LIMIT 1;
```

## 장점

1. **명확한 구분**: 시뮬레이션 데이터와 실제 데이터를 명확히 구분
2. **자동 필터링**: 모든 조회 쿼리에서 시뮬레이션 데이터 자동 제외
3. **성능 최적화**: 인덱스를 통한 빠른 조회
4. **확장성**: 향후 다른 데이터 소스 추가 시에도 유연하게 대응 가능

## 주의 사항

1. **마이그레이션 실행 전 백업**: 기존 데이터 백업 권장
2. **기존 시뮬레이션 데이터 마킹**: 마이그레이션 실행 시 기존 시뮬레이션 데이터가 자동으로 마킹됨
3. **API 호출 시 플래그 설정**: 시뮬레이션 데이터 생성 시 반드시 `isSimulation: true` 설정

## 관련 문서

- [시뮬레이션 데이터 문제점](./simulation-data-problems.md) - 문제점 상세 설명
- [시뮬레이션 데이터 관리](./simulation-data.md) - 데이터 관리 방법
- [데이터베이스 개요](../../DATABASE_OVERVIEW.md) - 데이터베이스 구조

---

**문서 버전:** 1.0  
**최종 업데이트:** 2025년 11월  
**작성자:** CareLink 개발팀

