# 마이그레이션 실행 가이드

## 1단계: 데이터베이스 뷰 생성

### 실행 방법

#### 방법 1: Supabase Dashboard 사용 (권장)

1. **Supabase Dashboard 접속**
   - https://supabase.com/dashboard 접속
   - 프로젝트 선택

2. **SQL Editor 열기**
   - 왼쪽 메뉴에서 "SQL Editor" 클릭
   - "New query" 버튼 클릭

3. **마이그레이션 파일 내용 복사**
   - `supabase/migrations/008_create_location_logs_views.sql` 파일 열기
   - 전체 내용 복사

4. **SQL 실행**
   - SQL Editor에 붙여넣기
   - "Run" 버튼 클릭 (또는 `Ctrl+Enter`)

5. **결과 확인**
   - 성공 메시지 확인
   - 왼쪽 메뉴에서 "Database" → "Views"에서 다음 뷰들이 생성되었는지 확인:
     - `location_logs_real`
     - `location_logs_simulation`
     - `location_logs_statistics`

#### 방법 2: Supabase CLI 사용

```bash
# 프로젝트 디렉토리로 이동
cd carelink

# 마이그레이션 실행
supabase migration up
```

### 실행 후 확인

다음 SQL 쿼리로 뷰가 정상적으로 생성되었는지 확인:

```sql
-- 뷰 목록 확인
SELECT 
  schemaname,
  viewname,
  definition
FROM pg_views
WHERE viewname IN ('location_logs_real', 'location_logs_simulation', 'location_logs_statistics')
ORDER BY viewname;
```

### 뷰 테스트

```sql
-- 실제 데이터 뷰 테스트
SELECT COUNT(*) as real_count
FROM location_logs_real;

-- 시뮬레이션 데이터 뷰 테스트
SELECT COUNT(*) as simulation_count
FROM location_logs_simulation;

-- 통계 뷰 테스트
SELECT 
  patient_id,
  device_id,
  real_count,
  simulation_count,
  total_count,
  latest_real_timestamp,
  latest_simulation_timestamp
FROM location_logs_statistics
LIMIT 10;
```

---

## 2단계: 인덱스 최적화

### 실행 방법

1단계와 동일한 방법으로 `supabase/migrations/009_optimize_location_logs_indexes.sql` 파일 실행

### 실행 후 확인

```sql
-- 인덱스 목록 확인
SELECT 
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename = 'location_logs'
  AND indexname IN (
    'idx_location_logs_patient_simulation_timestamp',
    'idx_location_logs_real_patient_timestamp',
    'idx_location_logs_simulation_patient_timestamp'
  )
ORDER BY indexname;
```

### 인덱스 사용 확인

```sql
-- 쿼리 실행 계획 확인 (인덱스 사용 여부)
EXPLAIN ANALYZE
SELECT *
FROM location_logs
WHERE patient_id = 'YOUR_PATIENT_ID'
  AND is_simulation = FALSE
ORDER BY timestamp DESC
LIMIT 100;
```

---

## 문제 해결

### 오류: "relation already exists"

뷰가 이미 존재하는 경우:
```sql
-- 기존 뷰 삭제 후 재생성
DROP VIEW IF EXISTS location_logs_statistics;
DROP VIEW IF EXISTS location_logs_simulation;
DROP VIEW IF EXISTS location_logs_real;
```

그 후 마이그레이션 파일 다시 실행

### 오류: "permission denied"

RLS (Row Level Security) 정책 확인:
```sql
-- 뷰에 대한 RLS 정책 확인
SELECT * FROM pg_policies WHERE tablename LIKE 'location_logs%';
```

필요시 RLS 정책 추가 (기존 location_logs 정책과 동일하게)

### 인덱스 생성 실패

인덱스가 이미 존재하는 경우:
- `CREATE INDEX IF NOT EXISTS` 구문 사용 중이므로 자동으로 건너뜀
- 기존 인덱스 확인 후 필요시 수동으로 삭제 후 재생성

---

## 롤백 방법

### 뷰 삭제

```sql
DROP VIEW IF EXISTS location_logs_statistics;
DROP VIEW IF EXISTS location_logs_simulation;
DROP VIEW IF EXISTS location_logs_real;
```

### 인덱스 삭제

```sql
DROP INDEX IF EXISTS idx_location_logs_simulation_patient_timestamp;
DROP INDEX IF EXISTS idx_location_logs_real_patient_timestamp;
DROP INDEX IF EXISTS idx_location_logs_patient_simulation_timestamp;
```

---

## 다음 단계

마이그레이션 실행 후:
1. ✅ API 테스트 (`/api/location/device/[deviceId]?dataSource=real`)
2. ✅ 프론트엔드 테스트 (`/tracking-map` 페이지)
3. ✅ 성능 확인 (쿼리 실행 시간 비교)

