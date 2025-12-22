# 데이터베이스 마이그레이션 요약

**최종 업데이트:** 2025년 1월

---

## 📋 전체 마이그레이션 목록

### ✅ 완료된 마이그레이션

| 순서 | 파일명 | 설명 | 의존성 |
|------|--------|------|--------|
| 0 | `000_drop_all_tables.sql` | 모든 테이블 삭제 (초기화용) | 없음 |
| 1 | `001_initial_schema.sql` | 기본 스키마 | 없음 |
| 2 | `002_create_smartthings_tokens.sql` | SmartThings 연동 | `users` |
| 3 | `003_create_emergency_reports.sql` | 긴급 신고 서비스 | `users`, `patients` |
| 4 | `004_create_activity_logs.sql` | 활동 로그 | `users`, `patients` |
| 5 | `005_create_geo_fences.sql` | Geo-fencing 서비스 | `users`, `patients` |
| 6 | `006_add_is_simulation_to_location_logs.sql` | 시뮬레이션 데이터 플래그 | `location_logs` |

### 상세 설명

**0. 000_drop_all_tables.sql**
- ⚠️ **주의:** 모든 테이블 및 관련 객체 삭제 (초기화용)
- 프로덕션 환경에서는 절대 사용하지 마세요
- 개발 환경에서 스키마를 완전히 초기화할 때만 사용

**1. 001_initial_schema.sql** - 기본 스키마
- `users` 테이블
- `patients` 테이블
- `devices` 테이블
- `location_logs` 테이블
- `update_updated_at_column()` 함수

**2. 002_create_smartthings_tokens.sql** - SmartThings 연동
- `smartthings_tokens` 테이블

**3. 003_create_emergency_reports.sql** - 긴급 신고 서비스
- `emergency_reports` 테이블

**4. 004_create_activity_logs.sql** - 활동 로그
- `activity_logs` 테이블

**5. 005_create_geo_fences.sql** - Geo-fencing 서비스
- `geo_fences` 테이블
- `geofence_alerts` 테이블

**6. 006_add_is_simulation_to_location_logs.sql** - 시뮬레이션 데이터 플래그
- `location_logs` 테이블에 `is_simulation` 컬럼 추가
- 기존 시뮬레이션 데이터 자동 마킹
- 성능 최적화를 위한 인덱스 추가

---

## 🗂️ 서비스별 테이블 매핑

### 메인 플랫폼 (carelink)

| 테이블 | 용도 | 마이그레이션 파일 |
|--------|------|------------------|
| `users` | 사용자 인증 및 권한 관리 | 001_initial_schema.sql |
| `patients` | 환자 정보 관리 | 001_initial_schema.sql |
| `devices` | 기기 관리 | 001_initial_schema.sql |
| `location_logs` | 위치 데이터 저장 | 001_initial_schema.sql |
| `smartthings_tokens` | SmartThings API 토큰 | 20251115000000_create_smartthings_tokens.sql |
| `activity_logs` | 일일 활동 로그 | 20251115000001_create_activity_logs.sql |

**의존성:**
- 모든 테이블은 `users` 테이블에 의존
- `patients`, `devices`, `location_logs`는 기본 스키마의 일부

### Geo-fencing 서비스 (carelink-geofencing-service)

| 테이블 | 용도 | 마이그레이션 파일 |
|--------|------|------------------|
| `geo_fences` | 안전 구역 설정 | 20251115000002_create_geo_fences.sql |
| `geofence_alerts` | 경보 로그 | 20251115000002_create_geo_fences.sql |

**의존성:**
- `patients` 테이블 (외래 키: `patient_id`)
- `users` 테이블 (외래 키: `user_id`)

### Emergency 서비스 (carelink-emergency-service)

| 테이블 | 용도 | 마이그레이션 파일 |
|--------|------|------------------|
| `emergency_reports` | 긴급 신고 관리 | 20251115000001_create_emergency_reports.sql |

**의존성:**
- `patients` 테이블 (외래 키: `patient_id`)
- `users` 테이블 (외래 키: `user_id`)

### AI 서비스 (carelink-ai-service)

**데이터베이스 테이블 없음**
- AI 서비스는 별도의 데이터베이스 테이블을 사용하지 않음
- 모델 파일 및 캐시만 사용
- 위치 데이터는 메인 플랫폼의 `location_logs` 테이블에서 읽음

---

## 📊 테이블 구조 상세

### users
**용도:** 사용자 인증 및 권한 관리

**컬럼:**
- `id` (UUID, PK)
- `email` (VARCHAR(255), UNIQUE, NOT NULL)
- `name` (VARCHAR(255), NOT NULL)
- `password_hash` (VARCHAR(255), NOT NULL)
- `role` (VARCHAR(50), DEFAULT 'user', CHECK: 'caregiver', 'operator', 'user')
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_users_email` (email)

**RLS 정책:**
- SELECT: 자신의 프로필만 조회 가능

---

### patients
**용도:** 환자 정보 관리

**컬럼:**
- `id` (UUID, PK)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE)
- `name` (VARCHAR(255), NOT NULL)
- `age` (INTEGER)
- `gender` (VARCHAR(20), CHECK: 'male', 'female', 'other')
- `diagnosis` (TEXT)
- `emergency_contact` (VARCHAR(255))
- `emergency_phone` (VARCHAR(50))
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_patients_user_id` (user_id)

**RLS 정책:**
- SELECT: 보호자는 자신의 환자만 조회, 운영자는 모든 환자 조회 가능

---

### devices
**용도:** 기기 정보 관리

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `device_id` (VARCHAR(255), UNIQUE, NOT NULL)
- `device_type` (VARCHAR(50), NOT NULL, CHECK: 'BLE', 'LoRa', 'GPS')
- `battery_level` (INTEGER, DEFAULT 100, CHECK: 0-100)
- `last_seen` (TIMESTAMP WITH TIME ZONE, DEFAULT NOW())
- `is_active` (BOOLEAN, DEFAULT true)
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_devices_patient_id` (patient_id)
- `idx_devices_device_id` (device_id)

**RLS 정책:**
- SELECT: 환자 소유자 또는 운영자만 조회 가능

---

### location_logs
**용도:** 위치 데이터 저장 (TimescaleDB 하이퍼테이블로 변환 가능)

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `device_id` (UUID, FK → devices.id, ON DELETE CASCADE)
- `latitude`, `longitude` (DOUBLE PRECISION, NOT NULL)
- `altitude`, `accuracy`, `speed`, `heading` (DOUBLE PRECISION)
- `battery_level` (INTEGER, NOT NULL, CHECK: 0-100)
- `signal_strength` (INTEGER)
- `timestamp` (TIMESTAMP WITH TIME ZONE, NOT NULL)
- `created_at` (TIMESTAMP WITH TIME ZONE, DEFAULT NOW())

**인덱스:**
- `idx_location_logs_patient_id` (patient_id)
- `idx_location_logs_device_id` (device_id)
- `idx_location_logs_timestamp` (timestamp DESC)

**RLS 정책:**
- SELECT: 환자 소유자 또는 운영자만 조회 가능

---

### smartthings_tokens
**용도:** SmartThings API 토큰 저장

**컬럼:**
- `id` (UUID, PK)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE, UNIQUE)
- `access_token` (TEXT, NOT NULL)
- `refresh_token` (TEXT, NOT NULL)
- `expires_at` (TIMESTAMP WITH TIME ZONE, NOT NULL)
- `token_type` (VARCHAR(50), DEFAULT 'Bearer')
- `scope` (TEXT)
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_smartthings_tokens_user_id` (user_id)
- `idx_smartthings_tokens_expires_at` (expires_at)

**RLS 정책:**
- SELECT: 자신의 토큰만 조회, 운영자는 모든 토큰 조회 가능
- INSERT: 자신의 토큰만 생성 가능
- UPDATE: 자신의 토큰만 수정 가능
- DELETE: 자신의 토큰만 삭제 가능

---

### activity_logs
**용도:** 일일 활동 로그 (행동 패턴 분석용)

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE)
- `activity_type` (VARCHAR(50), NOT NULL, CHECK: 'walking', 'resting', 'eating', 'medication', 'bathroom', 'other')
- `description` (TEXT)
- `location` (JSONB)
- `duration` (INTEGER, CHECK: 0-1440)
- `timestamp` (TIMESTAMP WITH TIME ZONE, DEFAULT NOW())
- `mood` (VARCHAR(20), CHECK: 'happy', 'calm', 'agitated', 'sad', 'neutral')
- `notes` (TEXT)
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_activity_logs_patient_id` (patient_id)
- `idx_activity_logs_user_id` (user_id)
- `idx_activity_logs_timestamp` (timestamp DESC)
- `idx_activity_logs_activity_type` (activity_type)

**RLS 정책:**
- SELECT: 자신의 환자에 대한 활동 로그만 조회, 운영자는 모든 로그 조회 가능
- INSERT: 자신의 환자에 대한 활동 로그만 생성 가능
- UPDATE: 자신의 환자에 대한 활동 로그만 수정 가능
- DELETE: 자신의 환자에 대한 활동 로그만 삭제 가능

---

### emergency_reports
**용도:** 긴급 신고 관리

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE)
- `status` (VARCHAR(20), DEFAULT 'pending', CHECK: 'pending', 'submitted', 'in_progress', 'completed', 'cancelled')
- `trigger_type` (VARCHAR(20), NOT NULL, CHECK: 'manual', 'geofence_exit', 'ai_high_risk')
- `latitude`, `longitude` (DOUBLE PRECISION, NOT NULL)
- `accuracy` (DOUBLE PRECISION)
- `risk_score` (DOUBLE PRECISION, CHECK: 0-1)
- `description` (TEXT)
- `control_center_report_id` (VARCHAR(255))
- `submitted_at`, `completed_at`, `cancelled_at` (TIMESTAMP WITH TIME ZONE)
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_emergency_reports_patient_id` (patient_id)
- `idx_emergency_reports_user_id` (user_id)
- `idx_emergency_reports_status` (status)
- `idx_emergency_reports_created_at` (created_at DESC)
- `idx_emergency_reports_trigger_type` (trigger_type)

**RLS 정책:**
- SELECT: 자신의 환자에 대한 신고만 조회, 운영자는 모든 신고 조회 가능
- INSERT: 자신의 환자에 대한 신고만 생성, 운영자는 모든 신고 생성 가능
- UPDATE: 자신의 환자에 대한 신고만 수정, 운영자는 모든 신고 수정 가능
- DELETE: 자신의 환자에 대한 신고만 삭제, 운영자는 모든 신고 삭제 가능

---

### geo_fences
**용도:** 안전 구역 설정

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `user_id` (UUID, FK → users.id, ON DELETE CASCADE)
- `name` (VARCHAR(255), NOT NULL)
- `type` (VARCHAR(50), NOT NULL, CHECK: 'circle', 'polygon')
- `geometry` (JSONB, NOT NULL) - GeoJSON 형식
- `is_active` (BOOLEAN, DEFAULT true)
- `buffer_distance` (INTEGER, DEFAULT 10, CHECK: 0-1000) - 미터 단위
- `created_at`, `updated_at` (TIMESTAMP WITH TIME ZONE)

**인덱스:**
- `idx_geo_fences_patient_id` (patient_id)
- `idx_geo_fences_user_id` (user_id)
- `idx_geo_fences_is_active` (is_active)

**RLS 정책:**
- SELECT: 자신의 환자에 대한 Geo-fence만 조회, 운영자는 모든 Geo-fence 조회 가능
- INSERT: 자신의 환자에 대한 Geo-fence만 생성 가능
- UPDATE: 자신의 환자에 대한 Geo-fence만 수정 가능
- DELETE: 자신의 환자에 대한 Geo-fence만 삭제 가능

---

### geofence_alerts
**용도:** 경보 로그 (이탈/진입 이벤트 기록)

**컬럼:**
- `id` (UUID, PK)
- `patient_id` (UUID, FK → patients.id, ON DELETE CASCADE)
- `geo_fence_id` (UUID, FK → geo_fences.id, ON DELETE CASCADE)
- `alert_type` (VARCHAR(20), NOT NULL, CHECK: 'exit', 'enter')
- `latitude`, `longitude` (DOUBLE PRECISION, NOT NULL)
- `distance` (DOUBLE PRECISION, NOT NULL) - 미터 단위
- `timestamp` (TIMESTAMP WITH TIME ZONE, DEFAULT NOW())
- `notification_sent` (BOOLEAN, DEFAULT false)
- `notification_channels` (TEXT[])
- `created_at` (TIMESTAMP WITH TIME ZONE, DEFAULT NOW())

**인덱스:**
- `idx_geofence_alerts_patient_id` (patient_id)
- `idx_geofence_alerts_geo_fence_id` (geo_fence_id)
- `idx_geofence_alerts_timestamp` (timestamp DESC)

**RLS 정책:**
- SELECT: 자신의 환자에 대한 경보만 조회, 운영자는 모든 경보 조회 가능

---

## 🔒 RLS (Row Level Security) 정책 요약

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
- `auth.uid()::text = user_id::text` - 사용자 ID 비교
- `patients.user_id::text = auth.uid()::text` - 환자 소유권 확인
- `users.role = 'operator'` - 운영자 권한 확인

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

## 📈 인덱스 요약

성능 최적화를 위한 인덱스:

### users
- `idx_users_email` (email) - 로그인 조회 최적화

### patients
- `idx_patients_user_id` (user_id) - 사용자별 환자 조회 최적화

### devices
- `idx_devices_patient_id` (patient_id) - 환자별 기기 조회 최적화
- `idx_devices_device_id` (device_id) - 기기 ID 조회 최적화

### location_logs
- `idx_location_logs_patient_id` (patient_id) - 환자별 위치 조회 최적화
- `idx_location_logs_device_id` (device_id) - 기기별 위치 조회 최적화
- `idx_location_logs_timestamp` (timestamp DESC) - 시간순 조회 최적화

### smartthings_tokens
- `idx_smartthings_tokens_user_id` (user_id) - 사용자별 토큰 조회 최적화
- `idx_smartthings_tokens_expires_at` (expires_at) - 만료 토큰 조회 최적화

### activity_logs
- `idx_activity_logs_patient_id` (patient_id) - 환자별 활동 조회 최적화
- `idx_activity_logs_user_id` (user_id) - 사용자별 활동 조회 최적화
- `idx_activity_logs_timestamp` (timestamp DESC) - 시간순 조회 최적화
- `idx_activity_logs_activity_type` (activity_type) - 활동 유형별 조회 최적화

### emergency_reports
- `idx_emergency_reports_patient_id` (patient_id) - 환자별 신고 조회 최적화
- `idx_emergency_reports_user_id` (user_id) - 사용자별 신고 조회 최적화
- `idx_emergency_reports_status` (status) - 상태별 조회 최적화
- `idx_emergency_reports_created_at` (created_at DESC) - 시간순 조회 최적화
- `idx_emergency_reports_trigger_type` (trigger_type) - 트리거 유형별 조회 최적화

### geo_fences
- `idx_geo_fences_patient_id` (patient_id) - 환자별 Geo-fence 조회 최적화
- `idx_geo_fences_user_id` (user_id) - 사용자별 Geo-fence 조회 최적화
- `idx_geo_fences_is_active` (is_active) - 활성 Geo-fence 조회 최적화

### geofence_alerts
- `idx_geofence_alerts_patient_id` (patient_id) - 환자별 경보 조회 최적화
- `idx_geofence_alerts_geo_fence_id` (geo_fence_id) - Geo-fence별 경보 조회 최적화
- `idx_geofence_alerts_timestamp` (timestamp DESC) - 시간순 조회 최적화

---

## ✅ 실행 체크리스트

Supabase에서 다음 순서로 마이그레이션을 실행하세요:

### 필수 순서

**0. (선택사항) 000_drop_all_tables.sql 실행**
- ⚠️ **주의:** 모든 테이블 삭제 (초기화 시에만 사용)
- 개발 환경에서 스키마를 완전히 초기화할 때만 실행
- 프로덕션 환경에서는 절대 사용하지 마세요

**1. 001_initial_schema.sql 실행**
- 기본 테이블 및 함수 생성
- RLS 정책 설정
- 의존성: 없음

**2. 002_create_smartthings_tokens.sql 실행**
- SmartThings 토큰 테이블 생성
- 의존성: `users` 테이블

**3. 003_create_emergency_reports.sql 실행**
- 긴급 신고 테이블 생성
- 의존성: `users`, `patients` 테이블

**4. 004_create_activity_logs.sql 실행**
- 활동 로그 테이블 생성
- 의존성: `users`, `patients` 테이블

**5. 005_create_geo_fences.sql 실행**
- Geo-fence 및 경보 테이블 생성
- 의존성: `users`, `patients` 테이블

### 실행 방법

**Supabase Dashboard:**
1. Supabase Dashboard → SQL Editor 접속
2. 각 마이그레이션 파일을 **순서대로** 복사
3. SQL Editor에 붙여넣기
4. 실행 버튼 클릭
5. 다음 마이그레이션으로 진행

**실행 순서:**
```
0. 000_drop_all_tables.sql (선택사항 - 초기화 시에만)
1. 001_initial_schema.sql
2. 002_create_smartthings_tokens.sql
3. 003_create_emergency_reports.sql
4. 004_create_activity_logs.sql
5. 005_create_geo_fences.sql
```

**Supabase CLI:**
```bash
# 프로젝트 디렉토리로 이동
cd carelink

# 개발 환경 초기화 (모든 마이그레이션 재실행)
supabase db reset

# 또는 특정 마이그레이션만 실행
supabase migration up
```

---

## 🔍 일관성 체크리스트

### ✅ 완료된 정리 사항

- [x] 외래 키 참조 통일: 모든 테이블이 `users(id)` 참조
- [x] RLS 정책 일관성: `auth.uid()::text = user_id::text` 패턴 통일
- [x] 트리거 함수 통일: 모든 테이블이 `update_updated_at_column()` 사용
- [x] RLS 정책 완성: 모든 테이블에 SELECT, INSERT, UPDATE, DELETE 정책 추가
- [x] 타임스탬프 형식 통일: `TIMESTAMP WITH TIME ZONE` 사용
- [x] 운영자 권한 통일: 모든 SELECT 정책에 운영자 권한 포함

---

## 📝 참고 사항

### 외래 키 정책

모든 외래 키는 `ON DELETE CASCADE`를 사용하여:
- 부모 레코드 삭제 시 자식 레코드도 자동 삭제
- 데이터 무결성 보장

### 타임스탬프

모든 타임스탬프는 `TIMESTAMP WITH TIME ZONE`을 사용하여:
- 시간대 정보 포함
- 일관된 시간 처리

### UUID 사용

모든 기본 키는 `UUID`를 사용하여:
- 분산 환경에서 고유성 보장
- 보안 강화 (순차적 ID 노출 방지)

---

## 🚀 다음 단계

1. **마이그레이션 실행**
   - Supabase Dashboard에서 순서대로 실행

2. **테스트 데이터 삽입**
   - 테스트 계정 생성
   - 샘플 환자 및 기기 데이터 추가

3. **RLS 정책 검증**
   - 각 역할별 권한 테스트
   - 데이터 접근 제어 확인

4. **인덱스 성능 확인**
   - 쿼리 성능 모니터링
   - 필요시 추가 인덱스 생성

---

**문서 버전:** 2.0  
**최종 수정일:** 2025년 1월
