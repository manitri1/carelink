# 데이터베이스 마이그레이션 가이드

이 디렉토리에는 CareLink 프로젝트의 모든 데이터베이스 마이그레이션 파일이 포함되어 있습니다.

---

## 📋 마이그레이션 파일 목록

마이그레이션 파일은 번호 순서대로 실행해야 합니다:

| 순서 | 파일명 | 설명 | 의존성 |
|------|--------|------|--------|
| 0 | `000_drop_all_tables.sql` | 모든 테이블 삭제 (초기화용) | 없음 |
| 1 | `001_initial_schema.sql` | 기본 스키마 생성 | 없음 |
| 2 | `002_create_smartthings_tokens.sql` | SmartThings 토큰 테이블 | `users` |
| 3 | `003_create_emergency_reports.sql` | 긴급 신고 테이블 | `users`, `patients` |
| 4 | `004_create_activity_logs.sql` | 활동 로그 테이블 | `users`, `patients` |
| 5 | `005_create_geo_fences.sql` | Geo-fence 테이블 | `users`, `patients` |

---

## 🚀 마이그레이션 실행 방법

### 방법 1: Supabase Dashboard (권장)

1. **Supabase Dashboard** → **SQL Editor** 접속
2. 각 마이그레이션 파일을 순서대로 복사하여 실행
3. 실행 순서:
   - `000_drop_all_tables.sql` (선택사항 - 초기화 시에만)
   - `001_initial_schema.sql`
   - `002_create_smartthings_tokens.sql`
   - `003_create_emergency_reports.sql`
   - `004_create_activity_logs.sql`
   - `005_create_geo_fences.sql`

### 방법 2: Supabase CLI

```bash
# 프로젝트 디렉토리로 이동
cd carelink

# 모든 마이그레이션 실행
supabase db reset

# 또는 특정 마이그레이션만 실행
supabase migration up
```

---

## 📝 마이그레이션 상세 설명

### 0. 000_drop_all_tables.sql

**용도:** 모든 테이블 및 관련 객체 삭제 (초기화용)

**⚠️ 주의사항:**
- 이 스크립트는 **모든 데이터를 삭제**합니다
- 프로덕션 환경에서는 **절대 사용하지 마세요**
- 개발 환경에서 스키마를 완전히 초기화할 때만 사용

**삭제 순서:**
1. 트리거 삭제
2. RLS 정책 삭제
3. 테이블 삭제 (의존성 역순)
4. 함수 삭제

**사용 시나리오:**
- 개발 환경 초기화
- 테스트 데이터베이스 리셋
- 스키마 재구성 전 정리

---

### 1. 001_initial_schema.sql

**용도:** 기본 스키마 생성

**생성 테이블:**
- `users` - 사용자 인증 및 권한 관리
- `patients` - 환자 정보 관리
- `devices` - 기기 정보 관리
- `location_logs` - 위치 데이터 저장

**생성 함수:**
- `update_updated_at_column()` - updated_at 자동 업데이트 함수

**RLS 정책:**
- 모든 테이블에 Row Level Security 활성화
- 사용자별 데이터 접근 제어

**의존성:** 없음

---

### 2. 002_create_smartthings_tokens.sql

**용도:** SmartThings API 연동을 위한 토큰 저장

**생성 테이블:**
- `smartthings_tokens` - SmartThings API 토큰 저장

**특징:**
- 사용자당 하나의 토큰만 저장 (UNIQUE 제약)
- 토큰 만료 시간 관리
- 자동 토큰 갱신 지원

**의존성:** `users` 테이블

**사용 서비스:** 메인 플랫폼 (`carelink`)

---

### 3. 003_create_emergency_reports.sql

**용도:** 긴급 신고 서비스용 테이블

**생성 테이블:**
- `emergency_reports` - 긴급 신고 관리

**특징:**
- 신고 상태 관리 (pending, submitted, in_progress, completed, cancelled)
- 트리거 유형 관리 (manual, geofence_exit, ai_high_risk)
- 위험 점수 저장
- 관제센터 연동 ID 저장

**의존성:** `users`, `patients` 테이블

**사용 서비스:** `carelink-emergency-service`

---

### 4. 004_create_activity_logs.sql

**용도:** 일일 활동 로그 저장

**생성 테이블:**
- `activity_logs` - 활동 로그

**특징:**
- 활동 유형 관리 (walking, resting, eating, medication, bathroom, other)
- 기분 상태 기록 (happy, calm, agitated, sad, neutral)
- 위치 정보 저장 (JSONB)
- 활동 지속 시간 기록

**의존성:** `users`, `patients` 테이블

**사용 서비스:** 메인 플랫폼 (`carelink`)

---

### 5. 005_create_geo_fences.sql

**용도:** Geo-fencing 서비스용 테이블

**생성 테이블:**
- `geo_fences` - 안전 구역 설정
- `geofence_alerts` - 경보 로그

**특징:**
- Geo-fence 타입 지원 (circle, polygon)
- GeoJSON 형식으로 지오메트리 저장
- 버퍼 거리 설정 (0-1000m)
- 이탈/진입 이벤트 기록
- 알림 전송 상태 관리

**의존성:** `users`, `patients` 테이블

**사용 서비스:** `carelink-geofencing-service`

---

## 🔒 RLS (Row Level Security) 정책

모든 테이블에 Row Level Security가 활성화되어 있습니다.

### 권한 구조

1. **일반 사용자 (caregiver/user)**
   - 자신의 데이터만 조회/수정/삭제 가능
   - 자신의 환자 데이터만 조회/수정/삭제 가능

2. **운영자 (operator)**
   - 모든 데이터 조회 가능
   - 모든 데이터 생성/수정/삭제 가능

### 정책 패턴

**일관된 패턴:**
```sql
-- 사용자 ID 비교
auth.uid()::text = user_id::text

-- 환자 소유권 확인
EXISTS (
  SELECT 1 FROM patients
  WHERE patients.id = [table].patient_id
  AND patients.user_id::text = auth.uid()::text
)

-- 운영자 권한 확인
EXISTS (
  SELECT 1 FROM users
  WHERE users.id::text = auth.uid()::text
  AND users.role = 'operator'
)
```

---

## 🔧 트리거 및 함수

### 공통 함수

**`update_updated_at_column()`**
- 모든 테이블의 `updated_at` 컬럼을 자동으로 업데이트
- `001_initial_schema.sql`에서 정의
- 모든 테이블에서 공통 사용

### 트리거 목록

| 테이블 | 트리거 이름 | 함수 |
|--------|------------|------|
| `users` | `update_users_updated_at` | `update_updated_at_column()` |
| `patients` | `update_patients_updated_at` | `update_updated_at_column()` |
| `devices` | `update_devices_updated_at` | `update_updated_at_column()` |
| `smartthings_tokens` | `update_smartthings_tokens_updated_at` | `update_updated_at_column()` |
| `activity_logs` | `update_activity_logs_updated_at` | `update_updated_at_column()` |
| `emergency_reports` | `update_emergency_reports_updated_at` | `update_updated_at_column()` |
| `geo_fences` | `update_geo_fences_updated_at` | `update_updated_at_column()` |

---

## 📊 테이블별 사용 서비스

| 테이블 | 사용 서비스 | 설명 |
|--------|------------|------|
| `users` | 메인 플랫폼 | 사용자 인증 및 권한 관리 |
| `patients` | 메인 플랫폼 | 환자 정보 관리 |
| `devices` | 메인 플랫폼 | 기기 정보 관리 |
| `location_logs` | 메인 플랫폼 | 위치 데이터 저장 |
| `smartthings_tokens` | 메인 플랫폼 | SmartThings API 토큰 |
| `activity_logs` | 메인 플랫폼 | 일일 활동 로그 |
| `emergency_reports` | Emergency Service | 긴급 신고 관리 |
| `geo_fences` | Geo-fencing Service | 안전 구역 설정 |
| `geofence_alerts` | Geo-fencing Service | 경보 로그 |

---

## ⚠️ 주의사항

### 실행 순서

1. **반드시 순서대로 실행**: 마이그레이션은 번호 순서대로 실행해야 합니다
2. **의존성 확인**: 각 마이그레이션은 이전 마이그레이션에 의존합니다
3. **초기화 스크립트**: `000_drop_all_tables.sql`은 개발 환경에서만 사용하세요

### 데이터 손실

- `000_drop_all_tables.sql` 실행 시 **모든 데이터가 삭제**됩니다
- 프로덕션 환경에서는 절대 사용하지 마세요
- 백업 후 실행하세요

### RLS 정책

- 모든 테이블에 Row Level Security가 활성화되어 있습니다
- 테스트 시 적절한 사용자로 로그인해야 데이터를 조회할 수 있습니다
- 운영자 계정으로 로그인하면 모든 데이터를 조회할 수 있습니다

### 외래 키 제약 조건

- 테이블 간 외래 키 제약 조건이 설정되어 있습니다
- 부모 레코드 삭제 시 자식 레코드도 자동 삭제됩니다 (`ON DELETE CASCADE`)

---

## 🔄 마이그레이션 롤백

마이그레이션을 롤백해야 하는 경우:

### 방법 1: 삭제 스크립트 사용

```sql
-- 000_drop_all_tables.sql 실행
-- 모든 테이블이 삭제됩니다
```

### 방법 2: 수동 롤백

역순으로 테이블 삭제:

```sql
-- 5. Geo-fences 롤백
DROP TABLE IF EXISTS geofence_alerts CASCADE;
DROP TABLE IF EXISTS geo_fences CASCADE;

-- 4. Activity Logs 롤백
DROP TABLE IF EXISTS activity_logs CASCADE;

-- 3. Emergency Reports 롤백
DROP TABLE IF EXISTS emergency_reports CASCADE;

-- 2. SmartThings 토큰 롤백
DROP TABLE IF EXISTS smartthings_tokens CASCADE;

-- 1. 초기 스키마는 롤백하지 않음 (기본 테이블)
```

---

## 🐛 문제 해결

### 마이그레이션 실행 오류

**외래 키 제약 조건 오류:**
- 이전 마이그레이션이 제대로 실행되었는지 확인
- 의존성 순서 확인

**RLS 정책 오류:**
- `auth.uid()` 함수가 제대로 작동하는지 확인
- Supabase 인증이 활성화되어 있는지 확인

**인덱스 중복 오류:**
- 이미 존재하는 인덱스는 `IF NOT EXISTS`로 자동 처리됨
- 오류가 발생하면 수동으로 삭제 후 재실행

### 테이블이 보이지 않는 경우

1. Supabase Dashboard에서 테이블 목록 새로고침
2. RLS 정책으로 인해 테이블이 보이지 않을 수 있음 (정상 동작)
3. SQL Editor에서 직접 쿼리 실행하여 확인:
   ```sql
   SELECT * FROM information_schema.tables 
   WHERE table_schema = 'public';
   ```

### 트리거가 작동하지 않는 경우

1. 트리거가 생성되었는지 확인:
   ```sql
   SELECT * FROM information_schema.triggers 
   WHERE trigger_schema = 'public';
   ```
2. 함수가 존재하는지 확인:
   ```sql
   SELECT * FROM information_schema.routines 
   WHERE routine_schema = 'public' 
   AND routine_name = 'update_updated_at_column';
   ```

---

## 📚 추가 정보

- [MIGRATION_SUMMARY.md](./MIGRATION_SUMMARY.md) - 상세한 테이블 구조 및 정책 설명
- [Supabase 마이그레이션 가이드](https://supabase.com/docs/guides/cli/local-development#database-migrations)
- [RLS 정책 문서](https://supabase.com/docs/guides/auth/row-level-security)
- [PostgreSQL 외래 키 문서](https://www.postgresql.org/docs/current/ddl-constraints.html#DDL-CONSTRAINTS-FK)

---

**문서 버전:** 2.0  
**최종 수정일:** 2025년 1월
