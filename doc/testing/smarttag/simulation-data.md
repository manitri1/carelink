# 시뮬레이션 데이터 관리 및 필터링

## 문제 상황

트래킹 테스트 페이지(`/tracking-test`)를 사용하여 생성된 시뮬레이션 데이터가 데이터베이스에 저장되어 실제 위치 데이터와 혼재되어 있습니다.

## 시뮬레이션 vs 실제 데이터 구분

### 시뮬레이션 데이터 (트래킹 테스트)

**출처:** `/tracking-test` 페이지

**특징:**
- 정확도가 일정함 (10-15m)
- 원형 경로로 이동
- 배터리 레벨이 시간에 따라 선형 감소
- 속도가 계산된 값
- 좌표: 포항 기본값 (36.0322, 129.3650) 또는 서울시청 (37.5665, 126.978)

**⚠️ 중요**: 트래킹 테스트 페이지에서 생성된 데이터는 **테스트용 시뮬레이션 데이터**입니다.

### 실제 위치 데이터 (SmartThings)

**출처:** SmartThings 웹훅 또는 직접 API 호출

**특징:**
- 정확도가 다양함 (GPS 신호에 따라)
- 실제 이동 경로
- 배터리 레벨이 실제 값
- 속도가 실제 GPS 속도
- 좌표: 실제 태그 위치

## 문제 현상

### 문제 1: 시뮬레이션 데이터가 최신 위치로 표시됨

**증상:**
- 실제 태그 위치: 36.095522, 129.330488
- 표시되는 위치: 36.0322, 129.365 (시뮬레이션 위치)
- 시뮬레이션 데이터의 `timestamp`가 실제 태그 데이터보다 최신

**원인:**
- 트래킹 테스트 페이지에서 생성된 시뮬레이션 데이터가 데이터베이스에 저장됨
- 시뮬레이션 데이터의 `timestamp`가 실제 태그 데이터보다 최신일 수 있음
- 최신 위치 조회 시 시뮬레이션 데이터가 반환됨

**확인 방법:**
```sql
-- 최근 위치 데이터 확인 (timestamp 기준)
SELECT 
  ll.id,
  d.device_id,
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  ll.created_at,
  CASE 
    WHEN (ll.latitude BETWEEN 36.09 AND 36.10) 
     AND (ll.longitude BETWEEN 129.33 AND 129.34)
    THEN '실제 태그 위치 (36.095522, 129.330488)'
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
    THEN '시뮬레이션 위치 (36.0322, 129.365)'
    WHEN (ll.latitude BETWEEN 37.5565 AND 37.5765) 
     AND (ll.longitude BETWEEN 126.968 AND 126.988)
    THEN '서울시청 근처 (시뮬레이션 가능)'
    ELSE '기타'
  END as location_type,
  ROW_NUMBER() OVER (ORDER BY ll.timestamp DESC) as recency_rank
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
ORDER BY ll.timestamp DESC
LIMIT 20;
```

## 해결 방안

### 방안 1: 시뮬레이션 데이터 삭제 (즉시 해결)

**SQL 스크립트:**

```sql
-- 시뮬레이션 데이터 삭제 (포항 기본값 범위)
DELETE FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';

-- 서울시청 범위도 삭제 (필요시)
DELETE FROM location_logs
WHERE 
  (latitude BETWEEN 37.5565 AND 37.5765)
  AND (longitude BETWEEN 126.968 AND 126.988)
  AND (accuracy BETWEEN 10 AND 15)
  AND created_at >= NOW() - INTERVAL '7 days';
```

**삭제 전 확인:**
```sql
-- 삭제될 데이터 확인
SELECT 
  COUNT(*) as count,
  MIN(timestamp) as earliest,
  MAX(timestamp) as latest
FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';
```

**장점:**
- 즉시 문제 해결
- 데이터베이스 정리

**단점:**
- 테스트 데이터 손실
- 향후 시뮬레이션 데이터 생성 시 동일 문제 재발

### 방안 2: 최신 위치 조회 시 시뮬레이션 데이터 제외 (권장)

**구현 방법:**

`findLatestLocationByPatientId` 함수 수정하여 시뮬레이션 위치 범위를 제외

**시뮬레이션 위치 범위 정의:**
- 포항 기본값: 36.0322, 129.3650 (±0.01 범위)
- 서울시청: 37.5665, 126.9780 (±0.01 범위)

**코드 수정 예시:**
```typescript
// carelink/src/lib/location/db-supabase.ts

export async function findLatestLocationByPatientId(
  patientId: string
): Promise<LocationLog | null> {
  console.log('[DB Supabase] findLatestLocationByPatientId 호출:', patientId);
  
  try {
    // 시뮬레이션 위치 범위 제외
    const { data, error } = await supabase
      .from('location_logs')
      .select('*')
      .eq('patient_id', patientId)
      // 시뮬레이션 위치 제외
      .not('latitude', 'gte', 36.02)  // 포항 기본값 범위 제외
      .not('latitude', 'lte', 36.05)
      .not('longitude', 'gte', 129.35)
      .not('longitude', 'lte', 129.37)
      // 서울시청 범위도 제외 (필요시)
      .not('latitude', 'gte', 37.55)
      .not('latitude', 'lte', 37.58)
      .not('longitude', 'gte', 126.96)
      .not('longitude', 'lte', 126.99)
      .order('timestamp', { ascending: false })
      .limit(1);

    // ... 나머지 코드
  }
}
```

**장점:**
- 시뮬레이션 데이터를 유지하면서 실제 데이터만 조회
- 향후 시뮬레이션 데이터 생성 시에도 문제 없음
- 테스트 데이터 보존

**단점:**
- 코드 수정 필요
- 시뮬레이션 위치 범위를 하드코딩해야 함

### 방안 3: 시뮬레이션 데이터 플래그 추가 (장기적 해결)

**구현 방법:**

1. `location_logs` 테이블에 `is_simulation` 컬럼 추가
2. 시뮬레이션 데이터 저장 시 `is_simulation = true` 설정
3. 최신 위치 조회 시 `is_simulation = false` 조건 추가

**마이그레이션:**
```sql
-- 컬럼 추가
ALTER TABLE location_logs 
ADD COLUMN is_simulation BOOLEAN DEFAULT FALSE;

-- 기존 시뮬레이션 데이터 마킹
UPDATE location_logs
SET is_simulation = TRUE
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';
```

**코드 수정:**
```typescript
// 시뮬레이션 데이터 저장 시
const insertData = {
  // ... 기존 필드들
  is_simulation: true,  // 시뮬레이션 데이터 표시
};

// 최신 위치 조회 시
.eq('is_simulation', false)  // 시뮬레이션 데이터 제외
```

**장점:**
- 가장 정확한 방법
- 시뮬레이션 데이터와 실제 데이터를 명확히 구분
- 향후 확장성 좋음

**단점:**
- 데이터베이스 스키마 변경 필요
- 마이그레이션 작업 필요

## 정리 방법

### 방법 1: SQL 스크립트 사용 (권장)

**Supabase 대시보드에서 실행:**

1. Supabase 대시보드 접속
2. SQL Editor 열기
3. `scripts/cleanup_simulation_data.sql` 파일 내용 복사하여 실행

**또는 psql로 실행:**

```bash
psql -h [host] -U [user] -d [database] -f scripts/cleanup_simulation_data.sql
```

### 방법 2: TypeScript 스크립트 사용

**드라이런 모드 (삭제하지 않고 조회만):**

```bash
npx tsx scripts/cleanup_simulation_data.ts
```

**실제 삭제:**

```bash
npx tsx scripts/cleanup_simulation_data.ts --delete
```

### 방법 3: 수동 삭제 (Supabase 대시보드)

1. Supabase 대시보드 → Table Editor → `location_logs` 테이블
2. 필터 적용:
   - `latitude`: 36.03 ~ 36.04 (포항 기본값) 또는 37.5565 ~ 37.5765 (서울시청)
   - `longitude`: 129.36 ~ 129.37 (포항 기본값) 또는 126.968 ~ 126.988 (서울시청)
   - `accuracy`: 10 ~ 15
   - `created_at`: 최근 7일
3. 선택된 행 삭제

## 삭제 전 확인 사항

### 1. 백업 (권장)

```sql
-- 삭제 전 백업 테이블 생성
CREATE TABLE location_logs_backup AS 
SELECT * FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';
```

### 2. 삭제 대상 확인

```sql
-- 삭제될 데이터 확인
SELECT 
  COUNT(*) as count,
  MIN(created_at) as earliest,
  MAX(created_at) as latest
FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days';
```

### 3. 샘플 데이터 확인

```sql
-- 삭제될 데이터 샘플 조회
SELECT 
  id,
  device_id,
  latitude,
  longitude,
  accuracy,
  timestamp,
  created_at
FROM location_logs
WHERE 
  (latitude BETWEEN 36.03 AND 36.04)
  AND (longitude BETWEEN 129.36 AND 129.37)
  AND created_at >= NOW() - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 10;
```

## 정리 후 다음 단계

### 1단계: 데이터베이스 확인

```sql
-- 최근 위치 데이터 확인
SELECT 
  ll.id,
  d.device_id,
  ll.latitude,
  ll.longitude,
  ll.accuracy,
  ll.timestamp,
  CASE 
    WHEN (ll.latitude BETWEEN 36.0 AND 36.1) 
     AND (ll.longitude BETWEEN 129.3 AND 129.4)
    THEN '포항 지역'
    WHEN (ll.latitude BETWEEN 37.5565 AND 37.5765) 
     AND (ll.longitude BETWEEN 126.968 AND 126.988)
    THEN '서울시청 근처 (시뮬레이션 가능)'
    ELSE '기타 지역'
  END as location_type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
ORDER BY ll.created_at DESC
LIMIT 20;
```

### 2단계: 실제 SmartThings 웹훅 확인

**터미널 로그에서 확인:**

```bash
# 다음 로그 메시지가 보여야 합니다:
[SmartThings Webhook] Converted location: {...}
[DB Supabase] 저장된 위치 로그: {...}
```

**확인 사항:**
- [ ] SmartThings 웹훅이 정상 작동하는지
- [ ] 위치 데이터가 실제 포항 좌표인지
- [ ] 데이터 수집 주기가 정상인지

### 3단계: 대시보드에서 확인

1. **대시보드 접속**: `/dashboard`
2. **환자 선택**: 해당 환자 선택
3. **지도 확인**: 
   - 포항 지역에 마커가 표시되는지 확인
   - 좌표가 실제 위치와 일치하는지 확인

## 권장 해결 순서

### 즉시 해결 (1단계)
1. **방안 1**: 시뮬레이션 데이터 삭제 (SQL 스크립트 실행)
   - 즉시 문제 해결
   - 실제 태그 위치가 표시됨

### 단기 해결 (2단계)
2. **방안 2**: 최신 위치 조회 시 시뮬레이션 데이터 제외
   - 코드 수정으로 영구적 해결
   - 향후 시뮬레이션 데이터 생성 시에도 문제 없음

### 장기 해결 (3단계)
3. **방안 3**: 시뮬레이션 데이터 플래그 추가
   - 가장 정확하고 확장 가능한 방법
   - 데이터베이스 스키마 개선

## 확인 방법

### 해결 전 확인
```sql
-- 현재 최신 위치 확인
SELECT 
  ll.latitude,
  ll.longitude,
  ll.timestamp,
  CASE 
    WHEN (ll.latitude BETWEEN 36.03 AND 36.04) 
     AND (ll.longitude BETWEEN 129.36 AND 129.37)
    THEN '시뮬레이션'
    ELSE '실제'
  END as type
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
ORDER BY ll.timestamp DESC
LIMIT 1;
```

### 해결 후 확인
```sql
-- 실제 태그 위치 확인
SELECT 
  ll.latitude,
  ll.longitude,
  ll.timestamp
FROM location_logs ll
JOIN devices d ON ll.device_id = d.id
WHERE d.device_id = 'RF7Y9B6RCFXAMB'
  AND NOT (
    (ll.latitude BETWEEN 36.03 AND 36.04)
    AND (ll.longitude BETWEEN 129.36 AND 129.37)
  )
ORDER BY ll.timestamp DESC
LIMIT 1;
```

## 예방 방법

1. **트래킹 테스트는 테스트용으로만 사용**
   - 실제 운영 환경에서는 사용하지 마세요
   - 테스트 후 시뮬레이션 데이터는 즉시 삭제

2. **실제 위치 데이터는 SmartThings 웹훅 사용**
   - SmartThings 앱에서 위치 공유 활성화
   - 웹훅이 정상적으로 작동하는지 확인

3. **데이터 출처 구분**
   - 대시보드에서 위치를 확인할 때 실제 데이터인지 확인
   - 터미널 로그를 통해 데이터 출처 확인

## 주의 사항

1. **백업 필수**: 삭제 전에 반드시 백업하세요
2. **실제 데이터 확인**: 포항 기본값 범위에 실제로 있을 수도 있으므로 확인 필요
3. **시간 범위 조정**: `daysAgo` 값을 조정하여 삭제 범위 변경 가능

## 확인 체크리스트

- [ ] 시뮬레이션 데이터 삭제 완료
- [ ] 실제 위치 데이터 확인 (포항 좌표)
- [ ] SmartThings 웹훅 정상 작동 확인
- [ ] 대시보드에서 올바른 위치 표시 확인
- [ ] 위치 데이터 수집 주기 정상 확인

## 관련 파일

- `carelink/src/lib/location/db-supabase.ts` - 최신 위치 조회 함수
- `carelink/scripts/cleanup_simulation_data.sql` - 시뮬레이션 데이터 삭제 스크립트
- `carelink/scripts/cleanup_simulation_data.ts` - TypeScript 삭제 스크립트
- `carelink/src/app/tracking-test/page.tsx` - 시뮬레이션 데이터 생성
- `carelink/scripts/check_latest_location.sql` - 최신 위치 확인 SQL

