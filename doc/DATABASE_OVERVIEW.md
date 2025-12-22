# CareLink Supabase 데이터베이스 개요

**최종 업데이트:** 2025년 11월

---

## 📋 목차

1. [개요](#개요)
2. [데이터베이스 구조](#데이터베이스-구조)
3. [테이블 상세](#테이블-상세)
4. [데이터 소스](#데이터-소스)
5. [관계도 (ERD)](#관계도-erd)
6. [보안 정책 (RLS)](#보안-정책-rls)
7. [인덱스](#인덱스)
8. [트리거 및 함수](#트리거-및-함수)
9. [마이그레이션](#마이그레이션)

---

## 개요

CareLink 프로젝트는 **Supabase**를 메인 데이터베이스로 사용합니다. Supabase는 PostgreSQL 기반의 오픈소스 Firebase 대안으로, 실시간 기능, 인증, Row Level Security (RLS) 등의 기능을 제공합니다.

### 주요 특징

- **PostgreSQL 기반**: 강력한 관계형 데이터베이스
- **Row Level Security (RLS)**: 테이블 단위의 세밀한 접근 제어
- **실시간 구독**: 데이터 변경 사항 실시간 수신
- **자동 인증**: Supabase Auth와 통합
- **REST API**: 자동 생성되는 REST API
- **타임스탬프**: 모든 테이블에 `created_at`, `updated_at` 자동 관리

### 데이터베이스 버전

- **PostgreSQL**: 15.x (Supabase 기본 버전)
- **UUID**: 모든 기본 키는 UUID 사용
- **타임존**: `TIMESTAMP WITH TIME ZONE` 사용

---

## 데이터베이스 구조

### 테이블 목록

총 **9개의 테이블**이 있습니다:

| 순서 | 테이블명 | 용도 | 마이그레이션 파일 |
|------|---------|------|------------------|
| 1 | `users` | 사용자 인증 및 권한 관리 | `001_initial_schema.sql` |
| 2 | `patients` | 환자 정보 관리 | `001_initial_schema.sql` |
| 3 | `devices` | 기기 관리 (Smart Tag 2 등) | `001_initial_schema.sql` |
| 4 | `location_logs` | 위치 데이터 저장 | `001_initial_schema.sql` |
| 5 | `smartthings_tokens` | SmartThings API 토큰 | `002_create_smartthings_tokens.sql` |
| 6 | `emergency_reports` | 긴급 신고 관리 | `003_create_emergency_reports.sql` |
| 7 | `activity_logs` | 일일 활동 로그 | `004_create_activity_logs.sql` |
| 8 | `geo_fences` | 안전 구역 설정 | `005_create_geo_fences.sql` |
| 9 | `geofence_alerts` | 경보 로그 | `005_create_geo_fences.sql` |

### 서비스별 테이블 매핑

#### 메인 플랫폼 (carelink)
- `users`, `patients`, `devices`, `location_logs`
- `smartthings_tokens`, `activity_logs`

#### Emergency 서비스
- `emergency_reports`

#### Geo-fencing 서비스
- `geo_fences`, `geofence_alerts`

#### AI 서비스
- **데이터베이스 테이블 없음**
- 모델 파일 및 캐시만 사용
- 위치 데이터는 `location_logs` 테이블에서 읽음

---

## 테이블 상세

### 1. users

**용도:** 사용자 인증 및 권한 관리

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 사용자 고유 ID |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | 이메일 주소 (로그인 ID) |
| `name` | VARCHAR(255) | NOT NULL | 사용자 이름 |
| `password_hash` | VARCHAR(255) | NOT NULL | 비밀번호 해시 |
| `role` | VARCHAR(50) | DEFAULT 'user', CHECK | 역할: 'caregiver', 'operator', 'user' |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**인덱스:**
- `idx_users_email` (email) - 로그인 조회 최적화

**RLS 정책:**
- SELECT: 자신의 프로필만 조회 가능

---

### 2. patients

**용도:** 환자 정보 관리

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 환자 고유 ID |
| `user_id` | UUID | FK → users.id, NOT NULL | 보호자 사용자 ID |
| `name` | VARCHAR(255) | NOT NULL | 환자 이름 |
| `age` | INTEGER | | 나이 |
| `gender` | VARCHAR(20) | CHECK | 성별: 'male', 'female', 'other' |
| `diagnosis` | TEXT | | 진단명 |
| `emergency_contact` | VARCHAR(255) | | 긴급 연락처 이름 |
| `emergency_phone` | VARCHAR(50) | | 긴급 연락처 전화번호 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `user_id` → `users(id)` ON DELETE CASCADE

**인덱스:**
- `idx_patients_user_id` (user_id) - 사용자별 환자 조회 최적화

**RLS 정책:**
- SELECT: 보호자는 자신의 환자만 조회, 운영자는 모든 환자 조회 가능

---

### 3. devices

**용도:** 기기 정보 관리 (Smart Tag 2 등)

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 기기 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `device_id` | VARCHAR(255) | UNIQUE, NOT NULL | 기기 고유 식별자 (예: Smart Tag ID) |
| `device_type` | VARCHAR(50) | NOT NULL, CHECK | 기기 타입: 'BLE', 'LoRa', 'GPS' |
| `battery_level` | INTEGER | DEFAULT 100, CHECK 0-100 | 배터리 잔량 (%) |
| `last_seen` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 마지막 접속 시간 |
| `is_active` | BOOLEAN | DEFAULT true | 활성 상태 |
| `location_service_provider` | VARCHAR(50) | DEFAULT 'simulator', CHECK | 위치 서비스 제공자: 'smarttag', 'traccar', 'simulator' |
| `simulator_config` | JSONB | | 시뮬레이터 설정 (simulator 모드일 때만 사용) |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE

**인덱스:**
- `idx_devices_patient_id` (patient_id) - 환자별 기기 조회 최적화
- `idx_devices_device_id` (device_id) - 기기 ID 조회 최적화

**RLS 정책:**
- SELECT: 환자 소유자 또는 운영자만 조회 가능

**참고:**
- `location_service_provider`: 위치 데이터를 제공하는 서비스를 지정합니다.
  - `'simulator'`: 시뮬레이션 모드 (기본값, 실제 디바이스 없이 테스트 가능)
  - `'smarttag'`: SmartThings Smart Tag2
  - `'traccar'`: Traccar GPS 추적 플랫폼
- `simulator_config`는 JSONB 타입으로 다음 구조를 가집니다 (simulator 모드일 때만 사용):
  ```json
  {
    "simulationId": "string",      // 시뮬레이션 ID
    "pollingInterval": number,      // 폴링 간격 (초)
    "autoStart": boolean           // 자동 시작 여부
  }
  ```

---

### 4. location_logs

**용도:** 위치 데이터 저장 (TimescaleDB 하이퍼테이블로 변환 가능)

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 위치 로그 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `device_id` | UUID | FK → devices.id, NOT NULL | 기기 ID |
| `latitude` | DOUBLE PRECISION | NOT NULL | 위도 |
| `longitude` | DOUBLE PRECISION | NOT NULL | 경도 |
| `altitude` | DOUBLE PRECISION | | 고도 (미터) |
| `accuracy` | DOUBLE PRECISION | | GPS 정확도 (미터) |
| `speed` | DOUBLE PRECISION | | 이동 속도 (m/s) |
| `heading` | DOUBLE PRECISION | | 방향 (도) |
| `battery_level` | INTEGER | NOT NULL, CHECK 0-100 | 배터리 잔량 (%) |
| `signal_strength` | INTEGER | | 신호 강도 |
| `timestamp` | TIMESTAMP WITH TIME ZONE | NOT NULL | 위치 측정 시간 |
| `is_simulation` | BOOLEAN | DEFAULT false | 시뮬레이션 데이터 여부 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 레코드 생성 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE
- `device_id` → `devices(id)` ON DELETE CASCADE

**인덱스:**
- `idx_location_logs_patient_id` (patient_id) - 환자별 위치 조회 최적화
- `idx_location_logs_device_id` (device_id) - 기기별 위치 조회 최적화
- `idx_location_logs_timestamp` (timestamp DESC) - 시간순 조회 최적화

**RLS 정책:**
- SELECT: 환자 소유자 또는 운영자만 조회 가능

**참고:**
- `is_simulation`: 시뮬레이션 모드로 생성된 데이터인지 구분하는 플래그입니다.
  - `true`: 시뮬레이터로 생성된 가상 위치 데이터
  - `false`: 실제 디바이스로부터 수신된 위치 데이터
- TimescaleDB 하이퍼테이블로 변환 가능 (시계열 데이터 최적화)
- 대량의 위치 데이터 저장에 최적화

---

### 5. smartthings_tokens

**용도:** SmartThings API 토큰 저장

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 토큰 고유 ID |
| `user_id` | UUID | FK → users.id, UNIQUE, NOT NULL | 사용자 ID (1:1 관계) |
| `access_token` | TEXT | NOT NULL | Access Token |
| `refresh_token` | TEXT | NOT NULL | Refresh Token |
| `expires_at` | TIMESTAMP WITH TIME ZONE | NOT NULL | 토큰 만료 시간 |
| `token_type` | VARCHAR(50) | DEFAULT 'Bearer' | 토큰 타입 |
| `scope` | TEXT | | 토큰 권한 범위 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `user_id` → `users(id)` ON DELETE CASCADE

**인덱스:**
- `idx_smartthings_tokens_user_id` (user_id) - 사용자별 토큰 조회 최적화
- `idx_smartthings_tokens_expires_at` (expires_at) - 만료 토큰 조회 최적화

**RLS 정책:**
- SELECT: 자신의 토큰만 조회, 운영자는 모든 토큰 조회 가능
- INSERT: 자신의 토큰만 생성 가능
- UPDATE: 자신의 토큰만 수정 가능
- DELETE: 자신의 토큰만 삭제 가능

---

### 6. emergency_reports

**용도:** 긴급 신고 관리

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 신고 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `user_id` | UUID | FK → users.id, NOT NULL | 신고자 사용자 ID |
| `status` | VARCHAR(20) | DEFAULT 'pending', CHECK | 상태: 'pending', 'submitted', 'in_progress', 'completed', 'cancelled' |
| `trigger_type` | VARCHAR(20) | NOT NULL, CHECK | 트리거 타입: 'manual', 'geofence_exit', 'ai_high_risk' |
| `latitude` | DOUBLE PRECISION | NOT NULL | 위도 |
| `longitude` | DOUBLE PRECISION | NOT NULL | 경도 |
| `accuracy` | DOUBLE PRECISION | | GPS 정확도 (미터) |
| `risk_score` | DOUBLE PRECISION | CHECK 0-1 | 위험 점수 (0.0 ~ 1.0) |
| `description` | TEXT | | 신고 설명 |
| `control_center_report_id` | VARCHAR(255) | | 통제 센터 신고 ID |
| `submitted_at` | TIMESTAMP WITH TIME ZONE | | 제출 시간 |
| `completed_at` | TIMESTAMP WITH TIME ZONE | | 완료 시간 |
| `cancelled_at` | TIMESTAMP WITH TIME ZONE | | 취소 시간 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE
- `user_id` → `users(id)` ON DELETE CASCADE

**인덱스:**
- `idx_emergency_reports_patient_id` (patient_id) - 환자별 신고 조회 최적화
- `idx_emergency_reports_user_id` (user_id) - 사용자별 신고 조회 최적화
- `idx_emergency_reports_status` (status) - 상태별 조회 최적화
- `idx_emergency_reports_created_at` (created_at DESC) - 시간순 조회 최적화
- `idx_emergency_reports_trigger_type` (trigger_type) - 트리거 유형별 조회 최적화

**RLS 정책:**
- SELECT: 자신의 환자에 대한 신고만 조회, 운영자는 모든 신고 조회 가능
- INSERT: 자신의 환자에 대한 신고만 생성, 운영자는 모든 신고 생성 가능
- UPDATE: 자신의 환자에 대한 신고만 수정, 운영자는 모든 신고 수정 가능
- DELETE: 자신의 환자에 대한 신고만 삭제, 운영자는 모든 신고 삭제 가능

---

### 7. activity_logs

**용도:** 일일 활동 로그 (행동 패턴 분석용)

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 활동 로그 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `user_id` | UUID | FK → users.id, NOT NULL | 기록자 사용자 ID |
| `activity_type` | VARCHAR(50) | NOT NULL, CHECK | 활동 유형: 'walking', 'resting', 'eating', 'medication', 'bathroom', 'other' |
| `description` | TEXT | | 활동 설명 |
| `location` | JSONB | | 위치 정보 (GeoJSON 형식) |
| `duration` | INTEGER | CHECK 0-1440 | 활동 지속 시간 (분) |
| `timestamp` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 활동 시간 |
| `mood` | VARCHAR(20) | CHECK | 기분: 'happy', 'calm', 'agitated', 'sad', 'neutral' |
| `notes` | TEXT | | 메모 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE
- `user_id` → `users(id)` ON DELETE CASCADE

**인덱스:**
- `idx_activity_logs_patient_id` (patient_id) - 환자별 활동 조회 최적화
- `idx_activity_logs_user_id` (user_id) - 사용자별 활동 조회 최적화
- `idx_activity_logs_timestamp` (timestamp DESC) - 시간순 조회 최적화
- `idx_activity_logs_activity_type` (activity_type) - 활동 유형별 조회 최적화

**RLS 정책:**
- SELECT: 자신의 환자에 대한 활동 로그만 조회, 운영자는 모든 로그 조회 가능
- INSERT: 자신의 환자에 대한 활동 로그만 생성 가능
- UPDATE: 자신의 환자에 대한 활동 로그만 수정 가능
- DELETE: 자신의 환자에 대한 활동 로그만 삭제 가능

---

### 8. geo_fences

**용도:** 안전 구역 설정

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | Geo-fence 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `user_id` | UUID | FK → users.id, NOT NULL | 생성자 사용자 ID |
| `name` | VARCHAR(255) | NOT NULL | Geo-fence 이름 |
| `type` | VARCHAR(50) | NOT NULL, CHECK | 타입: 'circle', 'polygon' |
| `geometry` | JSONB | NOT NULL | GeoJSON 형식의 지오메트리 |
| `is_active` | BOOLEAN | DEFAULT true | 활성 상태 |
| `buffer_distance` | INTEGER | DEFAULT 10, CHECK 0-1000 | 버퍼 거리 (미터) |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |
| `updated_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 수정 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE
- `user_id` → `users(id)` ON DELETE CASCADE

**인덱스:**
- `idx_geo_fences_patient_id` (patient_id) - 환자별 Geo-fence 조회 최적화
- `idx_geo_fences_user_id` (user_id) - 사용자별 Geo-fence 조회 최적화
- `idx_geo_fences_is_active` (is_active) - 활성 Geo-fence 조회 최적화

**RLS 정책:**
- SELECT: 자신의 환자에 대한 Geo-fence만 조회, 운영자는 모든 Geo-fence 조회 가능
- INSERT: 자신의 환자에 대한 Geo-fence만 생성 가능
- UPDATE: 자신의 환자에 대한 Geo-fence만 수정 가능
- DELETE: 자신의 환자에 대한 Geo-fence만 삭제 가능

---

### 9. geofence_alerts

**용도:** 경보 로그 (이탈/진입 이벤트 기록)

**컬럼:**

| 컬럼명 | 타입 | 제약조건 | 설명 |
|--------|------|----------|------|
| `id` | UUID | PRIMARY KEY | 경보 고유 ID |
| `patient_id` | UUID | FK → patients.id, NOT NULL | 환자 ID |
| `geo_fence_id` | UUID | FK → geo_fences.id, NOT NULL | Geo-fence ID |
| `alert_type` | VARCHAR(20) | NOT NULL, CHECK | 경보 타입: 'exit', 'enter' |
| `latitude` | DOUBLE PRECISION | NOT NULL | 위도 |
| `longitude` | DOUBLE PRECISION | NOT NULL | 경도 |
| `distance` | DOUBLE PRECISION | NOT NULL | 거리 (미터) |
| `timestamp` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 경보 발생 시간 |
| `notification_sent` | BOOLEAN | DEFAULT false | 알림 전송 여부 |
| `notification_channels` | TEXT[] | | 알림 채널 목록 |
| `created_at` | TIMESTAMP WITH TIME ZONE | DEFAULT NOW() | 생성 시간 |

**외래 키:**
- `patient_id` → `patients(id)` ON DELETE CASCADE
- `geo_fence_id` → `geo_fences(id)` ON DELETE CASCADE

**인덱스:**
- `idx_geofence_alerts_patient_id` (patient_id) - 환자별 경보 조회 최적화
- `idx_geofence_alerts_geo_fence_id` (geo_fence_id) - Geo-fence별 경보 조회 최적화
- `idx_geofence_alerts_timestamp` (timestamp DESC) - 시간순 조회 최적화

**RLS 정책:**
- SELECT: 자신의 환자에 대한 경보만 조회, 운영자는 모든 경보 조회 가능

---

## 데이터 소스

### 1. 위치 데이터 (location_logs)

**데이터 소스:**
- **SmartThings 웹훅**: Smart Tag 2의 위치 데이터를 실시간으로 수신
  - 엔드포인트: `/api/webhooks/smartthings`
  - 형식: SmartThings Location Event
  - 처리 파일: `src/app/api/webhooks/smartthings/route.ts`
- **트래킹 테스트 페이지**: 시뮬레이션 데이터 생성 (개발/테스트용)
  - 페이지: `/tracking-test`
  - 엔드포인트: `/api/location/receive`

**데이터 흐름:**
```
SmartThings Smart Tag 2
  ↓ (위치 업데이트)
SmartThings Cloud
  ↓ (웹훅)
CareLink API (/api/webhooks/smartthings)
  ↓ (데이터 정규화 및 검증)
Supabase location_logs 테이블
```

**저장 함수:**
- `saveLocationData()` - `src/lib/location/db-supabase.ts`

---

### 2. 사용자 및 환자 데이터

**데이터 소스:**
- **사용자 등록**: 웹 UI를 통한 수동 입력
- **환자 등록**: 보호자가 웹 UI를 통해 환자 정보 입력

**저장 함수:**
- `createPatient()` - `src/lib/auth/db-supabase.ts`
- `createUser()` - `src/lib/auth/db-supabase.ts`

---

### 3. 기기 데이터 (devices)

**데이터 소스:**
- **SmartThings 웹훅**: 기기 등록 및 배터리 정보 업데이트
- **수동 등록**: 웹 UI를 통한 기기 등록

**저장 함수:**
- `createDevice()` - `src/lib/location/db-supabase.ts`
- `updateDevice()` - `src/lib/location/db-supabase.ts`

---

### 4. SmartThings 토큰 (smartthings_tokens)

**데이터 소스:**
- **OAuth 인증**: SmartThings OAuth 2.0 인증 플로우
- **토큰 갱신**: Refresh Token을 사용한 자동 갱신

**저장 함수:**
- `saveSmartThingsToken()` - `src/lib/smartthings/db.ts`

---

### 5. 긴급 신고 (emergency_reports)

**데이터 소스:**
- **수동 신고**: 보호자가 웹 UI를 통해 수동으로 신고
- **자동 신고 (Geo-fence)**: Geo-fencing 서비스에서 이탈 감지 시 자동 생성
- **자동 신고 (AI)**: AI 서비스에서 높은 위험 점수 감지 시 자동 생성

**트리거 타입:**
- `manual`: 수동 신고
- `geofence_exit`: Geo-fence 이탈
- `ai_high_risk`: AI 위험 점수 높음

---

### 6. 활동 로그 (activity_logs)

**데이터 소스:**
- **수동 입력**: 보호자가 웹 UI를 통해 활동 기록
- **자동 감지**: (향후 구현 예정) AI 서비스를 통한 활동 패턴 분석

**활동 유형:**
- `walking`: 보행
- `resting`: 휴식
- `eating`: 식사
- `medication`: 약물 복용
- `bathroom`: 화장실 이용
- `other`: 기타

---

### 7. Geo-fence (geo_fences)

**데이터 소스:**
- **수동 설정**: 보호자가 웹 UI를 통해 안전 구역 설정
- **Geo-fencing 서비스**: Geo-fence 생성 및 관리

**Geo-fence 타입:**
- `circle`: 원형 구역
- `polygon`: 다각형 구역

---

### 8. Geo-fence 경보 (geofence_alerts)

**데이터 소스:**
- **Geo-fencing 서비스**: 위치 데이터와 Geo-fence 비교 후 자동 생성
- **이벤트 타입**: `exit` (이탈), `enter` (진입)

---

## 관계도 (ERD)

```
users (1) ──< (N) patients
  │              │
  │              │
  │              ├──< (N) devices
  │              │       │
  │              │       └──< (N) location_logs
  │              │
  │              ├──< (N) emergency_reports
  │              │
  │              ├──< (N) activity_logs
  │              │
  │              └──< (N) geo_fences
  │                      │
  │                      └──< (N) geofence_alerts
  │
  └──< (1) smartthings_tokens
```

### 관계 설명

1. **users → patients**: 1:N (한 사용자가 여러 환자 관리)
2. **patients → devices**: 1:N (한 환자가 여러 기기 사용)
3. **devices → location_logs**: 1:N (한 기기가 여러 위치 데이터 생성)
4. **patients → location_logs**: 1:N (한 환자가 여러 위치 데이터 생성)
5. **users → smartthings_tokens**: 1:1 (한 사용자가 하나의 SmartThings 토큰)
6. **patients → emergency_reports**: 1:N (한 환자가 여러 긴급 신고)
7. **patients → activity_logs**: 1:N (한 환자가 여러 활동 로그)
8. **patients → geo_fences**: 1:N (한 환자가 여러 Geo-fence 설정)
9. **geo_fences → geofence_alerts**: 1:N (한 Geo-fence가 여러 경보 생성)

---

## 보안 정책 (RLS)

모든 테이블에 **Row Level Security (RLS)**가 활성화되어 있습니다.

### 권한 구조

#### 1. 일반 사용자 (caregiver/user)
- 자신의 데이터만 조회/수정/삭제 가능
- 자신의 환자 데이터만 조회/수정/삭제 가능
- 자신의 환자의 기기 및 위치 데이터만 조회 가능

#### 2. 운영자 (operator)
- 모든 데이터 조회 가능
- 모든 데이터 생성/수정/삭제 가능

### 정책 패턴

**일관된 패턴:**
```sql
-- 사용자 ID 비교
auth.uid()::text = user_id::text

-- 환자 소유권 확인
patients.user_id::text = auth.uid()::text

-- 운영자 권한 확인
users.role = 'operator'
```

### RLS 정책 예시

```sql
-- 환자 테이블 정책
CREATE POLICY "Caregivers can view own patients" ON patients
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM users
      WHERE users.id = patients.user_id
      AND (users.id::text = auth.uid()::text OR users.role = 'operator')
    )
  );
```

---

## 인덱스

성능 최적화를 위한 인덱스가 모든 테이블에 설정되어 있습니다.

### 주요 인덱스

1. **외래 키 인덱스**: 모든 외래 키에 인덱스 생성
2. **조회 최적화 인덱스**: 자주 조회되는 컬럼에 인덱스 생성
3. **시간순 조회 인덱스**: `timestamp`, `created_at` 컬럼에 DESC 인덱스 생성

### 인덱스 목록

| 테이블 | 인덱스 | 용도 |
|--------|--------|------|
| `users` | `idx_users_email` | 로그인 조회 최적화 |
| `patients` | `idx_patients_user_id` | 사용자별 환자 조회 |
| `devices` | `idx_devices_patient_id` | 환자별 기기 조회 |
| `devices` | `idx_devices_device_id` | 기기 ID 조회 |
| `location_logs` | `idx_location_logs_patient_id` | 환자별 위치 조회 |
| `location_logs` | `idx_location_logs_device_id` | 기기별 위치 조회 |
| `location_logs` | `idx_location_logs_timestamp` | 시간순 조회 |
| `smartthings_tokens` | `idx_smartthings_tokens_user_id` | 사용자별 토큰 조회 |
| `smartthings_tokens` | `idx_smartthings_tokens_expires_at` | 만료 토큰 조회 |
| `activity_logs` | `idx_activity_logs_patient_id` | 환자별 활동 조회 |
| `activity_logs` | `idx_activity_logs_timestamp` | 시간순 조회 |
| `emergency_reports` | `idx_emergency_reports_status` | 상태별 조회 |
| `geo_fences` | `idx_geo_fences_is_active` | 활성 Geo-fence 조회 |
| `geofence_alerts` | `idx_geofence_alerts_timestamp` | 시간순 조회 |

---

## 트리거 및 함수

### 공통 함수

#### `update_updated_at_column()`

**용도:** 모든 테이블의 `updated_at` 컬럼을 자동으로 업데이트

**정의:**
```sql
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

**사용 테이블:**
- `users`
- `patients`
- `devices`
- `smartthings_tokens`
- `activity_logs`
- `emergency_reports`
- `geo_fences`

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

## 마이그레이션

### 마이그레이션 파일 위치

```
carelink/supabase/migrations/
├── 000_drop_all_tables.sql (초기화용)
├── 001_initial_schema.sql
├── 002_create_smartthings_tokens.sql
├── 003_create_emergency_reports.sql
├── 004_create_activity_logs.sql
└── 005_create_geo_fences.sql
```

### 실행 순서

1. `001_initial_schema.sql` - 기본 스키마
2. `002_create_smartthings_tokens.sql` - SmartThings 연동
3. `003_create_emergency_reports.sql` - 긴급 신고 서비스
4. `004_create_activity_logs.sql` - 활동 로그
5. `005_create_geo_fences.sql` - Geo-fencing 서비스

### 실행 방법

**Supabase Dashboard:**
1. Supabase Dashboard → SQL Editor 접속
2. 각 마이그레이션 파일을 **순서대로** 복사
3. SQL Editor에 붙여넣기
4. 실행 버튼 클릭

**Supabase CLI:**
```bash
cd carelink
supabase db reset  # 모든 마이그레이션 재실행
```

---

## 참고 자료

- [마이그레이션 요약](./supabase/migrations/MIGRATION_SUMMARY.md)
- [Supabase 공식 문서](https://supabase.com/docs)
- [PostgreSQL 공식 문서](https://www.postgresql.org/docs/)

---

**문서 버전:** 1.0  
**최종 업데이트:** 2025년 11월  
**작성자:** CareLink 개발팀

