# CareLink 마이크로서비스 통합 운영 가이드

## 개요

CareLink의 세 개 마이크로서비스를 통합 운영하기 위해 필요한 변경 작업들을 정리한 문서입니다.

## 빠른 시작 (Quick Start)

### 1단계: 필수 도구 확인 및 설치

```powershell
# 필수 도구 확인
.\scripts\check-requirements.ps1
```

### 2단계: 초기 설정

```powershell
# Python 가상환경 설정
.\scripts\setup-python-venv.ps1

# 환경 변수 파일 생성
.\scripts\setup-env.ps1

# Redis 연결 확인
.\scripts\check-redis.ps1
```

### 3단계: 모든 서비스 시작

```powershell
# 방법 1: 각 서비스를 별도 창에서 시작 (권장)
.\scripts\start-local.ps1

# 방법 2: 한 터미널에서 모든 서비스 시작 (백그라운드)
.\scripts\start-local-single.ps1
```

### 4단계: 헬스 체크

```powershell
# 모든 서비스 상태 확인
.\scripts\health-check-local.ps1
```

### 5단계: 서비스 종료

```powershell
# 모든 서비스 종료
.\scripts\stop-local.ps1
```

---

## 서비스 구성

1. **carelink-ai-service** (Python/FastAPI)
   - 포트: 3002
   - AI 배회 패턴 분석 시스템
   - 이벤트: `location.received` 구독 → `ai.prediction` 발행

2. **carelink-geofencing-service** (Next.js/TypeScript)
   - 포트: 3001
   - Geo-fencing 경보 시스템
   - 이벤트: `location.received` 구독 → `geofence.exit` 발행

3. **carelink-emergency-service** (Next.js/TypeScript)
   - 포트: 3002
   - 긴급 신고 및 구조 요청 시스템
   - 이벤트: `geofence.exit`, `ai.prediction` 구독 → `emergency.triggered` 발행

## 필수 변경 작업

### 1. Windows 로컬 환경 설정

#### 1.1 필수 소프트웨어 설치

**필수 설치 항목:**
- **Node.js 18+**: Next.js 서비스 실행용
  - 다운로드: https://nodejs.org/
- **Python 3.10+**: AI 서비스 실행용
  - 다운로드: https://www.python.org/downloads/
- **Redis for Windows**: 이벤트 버스용
  - 다운로드: https://github.com/microsoftarchive/redis/releases
  - 또는 WSL2를 통한 Redis 설치

**설치 확인:**

```powershell
# 필수 도구 확인 스크립트 실행
.\scripts\check-requirements.ps1
```

**복사하여 실행:**
```powershell
.\scripts\check-requirements.ps1
```

#### 1.2 Python 가상환경 설정

**자동 설정 (권장):**

```powershell
# Python 가상환경 자동 생성 및 설정
.\scripts\setup-python-venv.ps1
```

**복사하여 실행:**
```powershell
.\scripts\setup-python-venv.ps1
```

이 스크립트는:
- 기존 가상환경을 자동으로 찾아 사용
- 없으면 새로 생성
- 필요한 의존성 자동 설치

**수동 설정 (필요한 경우):**

```powershell
cd carelink-ai-service
python -m venv CareLink
.\CareLink\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. 환경 변수 통합 관리

#### 2.1 공통 환경 변수 파일 생성

**참고**: `.env.shared.example` 파일을 참고하여 `.env.shared` 파일을 수동으로 생성하세요.
(보안상 `.env` 파일은 Git에 커밋되지 않습니다)

**`.env.shared`** (루트 디렉토리)
```env
# 공통 설정
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-key

# 로깅
LOG_LEVEL=INFO
```

#### 2.2 각 서비스별 환경 변수 파일

**carelink-ai-service/.env**
```env
# .env.shared에서 상속
SERVICE_NAME=carelink-ai-service
SERVICE_VERSION=1.0.0
APP_NAME=CareLink AI Service
APP_VERSION=1.0.0
PORT=3002
HOST=0.0.0.0

# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}

# 모델 저장 경로
MODEL_STORAGE_PATH=./models
DATASET_STORAGE_PATH=./data/datasets

# AI 모델
MODEL_PATH=./models
LSTM_MODEL_PATH=./models/location_pattern_lstm.pth
ISOLATION_FOREST_MODEL_PATH=./models/wandering_anomaly_detector.pkl
MODEL_VERSION=1.0.0

# 데이터베이스 (선택적)
USE_DATABASE=false
DATABASE_URL=

# 외부 서비스 연동
MAIN_SERVICE_URL=http://localhost:3001
API_KEY=

# 학습 설정
DEFAULT_EPOCHS=100
DEFAULT_BATCH_SIZE=32
DEFAULT_LEARNING_RATE=0.001

# 리소스 제한
MAX_CONCURRENT_TRAINING_JOBS=2
TRAINING_TIMEOUT=3600

# 예측 설정
SEQUENCE_LENGTH=60
FEATURE_DIM=8
PREDICTION_TIMEOUT=1.5

LOG_LEVEL=INFO
```

**carelink-geofencing-service/.env.local**
```env
# .env.shared에서 상속
APP_NAME=CareLink Geo-fencing Service
APP_VERSION=1.0.0
PORT=3001

# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스
DATABASE_URL=${DATABASE_URL}
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}

# Geo-fencing 설정
GEOFENCE_BUFFER_DISTANCE=10
MAX_RESPONSE_TIME=2

LOG_LEVEL=INFO
```

**carelink-emergency-service/.env.local**
```env
# .env.shared에서 상속
APP_NAME=CareLink Emergency Service
APP_VERSION=1.0.0
PORT=3002

# Redis (로컬)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스
DATABASE_URL=${DATABASE_URL}
SUPABASE_URL=${SUPABASE_URL}
SUPABASE_KEY=${SUPABASE_KEY}

# 관제센터 API
CONTROL_CENTER_API_URL=https://api.control-center.example.com
CONTROL_CENTER_API_KEY=your-control-center-api-key

# 자동 신고 설정
AUTO_REPORT_ENABLED=true
AUTO_REPORT_RISK_THRESHOLD=0.8

LOG_LEVEL=INFO
```

### 3. 네트워크 설정

#### 3.1 로컬 환경 통신 URL

**Windows 로컬 개발 환경**
- Redis: `redis://localhost:6379`
- 서비스 간 통신: `http://localhost:{port}`
  - AI Service: `http://localhost:3002`
  - Geo-fencing Service: `http://localhost:3001`
  - Emergency Service: `http://localhost:3003`

#### 3.2 설정 파일

각 서비스의 설정 파일에서 로컬 환경 URL 사용:

**carelink-ai-service/app/config.py**
```python
import os

redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379")
```

**carelink-geofencing-service/src/lib/config.ts**
```typescript
redis: {
  url: process.env.REDIS_URL || "redis://localhost:6379",
  db: parseInt(process.env.REDIS_DB || "0", 10),
},
```

**carelink-emergency-service/src/lib/config.ts**
```typescript
redis: {
  url: process.env.REDIS_URL || "redis://localhost:6379",
  db: parseInt(process.env.REDIS_DB || "0", 10),
},
```

### 4. 이벤트 버스 설정

#### 4.1 이벤트 채널 통일

모든 서비스에서 동일한 이벤트 채널 이름 사용:

- `location.received`: 위치 데이터 수신
- `geofence.exit`: Geo-fence 이탈
- `ai.prediction`: AI 예측 결과
- `emergency.triggered`: 긴급 신고 발생

#### 4.2 이벤트 스키마 검증

각 서비스에서 이벤트 스키마를 검증하는 미들웨어 추가:

**carelink-ai-service/app/services/event_subscriber.py**
```python
from pydantic import BaseModel, ValidationError

class LocationReceivedEvent(BaseModel):
    type: str
    payload: dict
    timestamp: str
    source: str

async def handle_location_received(event: dict, service: PredictionService):
    try:
        # 이벤트 스키마 검증
        validated_event = LocationReceivedEvent(**event)
        # ... 처리 로직
    except ValidationError as e:
        logger.error("Invalid event schema", error=str(e))
        return
```

### 5. 헬스 체크 및 모니터링

#### 5.1 통합 헬스 체크

**Windows PowerShell 스크립트 사용:**

```powershell
# 헬스 체크 스크립트 실행
.\scripts\health-check-local.ps1
```

**복사하여 실행:**
```powershell
.\scripts\health-check-local.ps1
```

이 스크립트는 다음을 확인합니다:
- AI Service: `http://localhost:3002/health`
- Geo-fencing Service: `http://localhost:3001/api/v1/health`
- Emergency Service: `http://localhost:3003/api/v1/health`
- Redis: 로컬 Redis 연결 확인

#### 5.2 각 서비스 헬스 체크 개선

**carelink-ai-service/app/main.py**
```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": settings.service_name,
        "version": settings.service_version,
        "components": {
            "database": check_database_health(),
            "storage": check_storage_health(),
            "models": check_models_health(),
        },
        "metrics": {
            "active_training_jobs": get_active_jobs_count(),
            "total_datasets": get_datasets_count(),
            "total_models": get_models_count(),
        },
    }
```

**헬스 체크 응답 예시:**
```json
{
  "status": "healthy",
  "service": "carelink-ai-service",
  "version": "1.0.0",
  "components": {
    "database": {"status": "healthy", "type": "file_storage"},
    "storage": {"status": "healthy"},
    "models": {"status": "healthy", "path": "./models"}
  },
  "metrics": {
    "active_training_jobs": 0,
    "total_datasets": 5,
    "total_models": 2
  }
}
```

### 6. 로깅 통합

#### 6.1 통합 로그 포맷

모든 서비스에서 동일한 로그 포맷 사용:

**JSON 로그 포맷**
```json
{
  "timestamp": "2025-01-15T10:30:00Z",
  "level": "INFO",
  "service": "carelink-ai-service",
  "message": "Prediction completed",
  "patient_id": "patient-uuid",
  "risk_score": 0.65
}
```

#### 6.2 로그 파일 위치

**Windows 로컬 환경:**
- 각 서비스의 로그는 콘솔에 출력
- 필요시 파일로 리다이렉트:
  ```powershell
  .\scripts\start-local.ps1 > logs\services.log 2>&1
  ```

### 7. 데이터베이스 마이그레이션

#### 7.1 마이그레이션 스크립트 통합

**루트 디렉토리에 `scripts/migrate-all.sh` 생성**
```bash
#!/bin/bash

echo "Running database migrations..."

# Supabase 마이그레이션 실행
# 각 서비스의 마이그레이션 파일을 순차적으로 실행

echo "✅ All migrations completed"
```

#### 7.2 마이그레이션 순서 확인

필요한 테이블 생성 순서:
1. `geo_fences` (geofencing-service)
2. `geofence_alerts` (geofencing-service)
3. `emergency_reports` (emergency-service)

### 8. API 게이트웨이 설정 (선택사항)

로컬 개발 환경에서는 각 서비스를 직접 포트로 접근합니다:
- AI Service: `http://localhost:3002`
- Geo-fencing Service: `http://localhost:3001`
- Emergency Service: `http://localhost:3003`

프로덕션 환경에서 API Gateway가 필요한 경우 별도로 구성합니다.

### 9. 배포 스크립트

#### 9.1 Windows 로컬 실행 스크립트

**참고**: 다음 PowerShell 스크립트들이 이미 생성되어 있습니다:
- `scripts/start-local.ps1` - 각 서비스를 별도 창에서 실행
- `scripts/start-local-single.ps1` - 한 터미널에서 모든 서비스 실행
- `scripts/stop-local.ps1` - 모든 서비스 종료
- `scripts/health-check-local.ps1` - 헬스 체크

**사용 방법:**

```powershell
# 모든 서비스 시작 (별도 창) - 권장
.\scripts\start-local.ps1

# 모든 서비스 시작 (한 터미널, 백그라운드)
.\scripts\start-local-single.ps1

# 서비스 종료
.\scripts\stop-local.ps1

# 헬스 체크
.\scripts\health-check-local.ps1
```

**복사하여 실행 (서비스 시작):**
```powershell
.\scripts\start-local.ps1
```

**복사하여 실행 (서비스 종료):**
```powershell
.\scripts\stop-local.ps1
```

**복사하여 실행 (헬스 체크):**
```powershell
.\scripts\health-check-local.ps1
```

#### 9.2 초기 설정 스크립트

```powershell
# 필수 도구 확인
.\scripts\check-requirements.ps1

# Python 가상환경 설정
.\scripts\setup-python-venv.ps1

# 환경 변수 파일 생성
.\scripts\setup-env.ps1

# Redis 연결 확인
.\scripts\check-redis.ps1
```

**복사하여 실행 (초기 설정 전체):**
```powershell
.\scripts\check-requirements.ps1
.\scripts\setup-python-venv.ps1
.\scripts\setup-env.ps1
.\scripts\check-redis.ps1
```

### 10. 개발 환경 설정

#### 10.1 Windows 로컬 개발 환경

**각 서비스 독립 실행:**

```powershell
# Redis 서버 시작
redis-server

# AI 서비스 (개발 모드 - 자동 리로드)
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 3002

# Geo-fencing 서비스 (개발 모드)
cd carelink-geofencing-service
npm run dev

# Emergency 서비스 (개발 모드)
cd carelink-emergency-service
npm run dev
```

**자동화 스크립트 사용 (권장):**

```powershell
# 모든 서비스를 자동으로 시작
.\scripts\start-local.ps1
```

**복사하여 실행:**
```powershell
.\scripts\start-local.ps1
```

### 11. 테스트 통합

#### 11.1 통합 테스트

**각 서비스별 테스트 실행:**

```powershell
# AI 서비스 테스트
cd carelink-ai-service
.\CareLink\Scripts\Activate.ps1
pytest tests/integration/

# Geo-fencing 서비스 테스트
cd ..\carelink-geofencing-service
npm test -- tests/integration/

# Emergency 서비스 테스트
cd ..\carelink-emergency-service
npm test -- tests/integration/
```

**복사하여 실행 (AI 서비스 테스트):**
```powershell
cd carelink-ai-service; .\CareLink\Scripts\Activate.ps1; pytest tests/integration/
```

**복사하여 실행 (Geo-fencing 서비스 테스트):**
```powershell
cd carelink-geofencing-service; npm test -- tests/integration/
```

**복사하여 실행 (Emergency 서비스 테스트):**
```powershell
cd carelink-emergency-service; npm test -- tests/integration/
```

### 12. 문서화

#### 12.1 API 문서 통합

각 서비스의 API 문서를 통합하여 단일 문서로 제공:

- OpenAPI/Swagger 스펙 통합
- Postman Collection 생성
- API 사용 예제 통합

#### 12.2 운영 가이드 작성

- 배포 절차
- 모니터링 방법
- 트러블슈팅 가이드
- 백업 및 복구 절차

## 우선순위별 작업 계획

### Phase 1: 기본 통합 (필수)
1. ✅ Windows 로컬 환경 설정
2. ✅ 환경 변수 통합
3. ✅ 네트워크 설정 (localhost)
4. ✅ 헬스 체크 구현

### Phase 2: 안정화 (중요)
5. ✅ 로깅 통합
6. ✅ 이벤트 버스 검증
7. ✅ 에러 핸들링 개선
8. ✅ 서비스 시작/종료 스크립트

### Phase 3: 고급 기능 (선택)
9. API 게이트웨이 설정 (프로덕션용)
10. 모니터링 대시보드
11. 자동 재시작 설정
12. CI/CD 파이프라인

## 체크리스트

### 환경 설정
- [ ] Node.js 18+ 설치 확인
- [ ] Python 3.10+ 설치 확인
- [ ] Redis for Windows 설치 및 실행 확인
- [ ] `.env.shared` 파일 생성 및 설정
- [ ] 각 서비스별 `.env` 파일 생성

### 서비스 설정
- [ ] Python 가상환경 설정 (`.\scripts\setup-python-venv.ps1`)
- [ ] 각 서비스의 의존성 설치 확인
- [ ] 환경 변수 파일 설정 (`.\scripts\setup-env.ps1`)

### 네트워크 설정
- [ ] Redis 연결 URL 확인 (`redis://localhost:6379`)
- [ ] 서비스 간 통신 URL 확인 (`http://localhost:{port}`)
- [ ] 각 서비스 포트 확인 (3002, 3001, 3003)

### 이벤트 버스
- [ ] 이벤트 채널 이름 통일 확인
- [ ] 이벤트 스키마 검증 추가
- [ ] 이벤트 발행/구독 테스트

### 테스트
- [ ] 각 서비스 단독 테스트
- [ ] 서비스 간 통신 테스트
- [ ] 이벤트 흐름 테스트
- [ ] 통합 테스트 실행

### 배포
- [ ] 배포 스크립트 작성
- [ ] 헬스 체크 스크립트 작성
- [ ] 로그 수집 설정
- [ ] 모니터링 설정

## 주요 PowerShell 명령어 요약

### 초기 설정
```powershell
.\scripts\check-requirements.ps1
.\scripts\setup-python-venv.ps1
.\scripts\setup-env.ps1
.\scripts\check-redis.ps1
```

### 서비스 실행
```powershell
# 모든 서비스 시작 (별도 창)
.\scripts\start-local.ps1

# 모든 서비스 시작 (한 터미널)
.\scripts\start-local-single.ps1
```

### 서비스 관리
```powershell
# 헬스 체크
.\scripts\health-check-local.ps1

# 서비스 종료
.\scripts\stop-local.ps1
```

### 개별 서비스 실행
```powershell
# Redis 시작
redis-server

# AI 서비스
cd carelink-ai-service; .\CareLink\Scripts\Activate.ps1; uvicorn app.main:app --reload --host 0.0.0.0 --port 3002

# Geo-fencing 서비스
cd carelink-geofencing-service; npm run dev

# Emergency 서비스
cd carelink-emergency-service; npm run dev
```

## 참고 사항

1. **Supabase 사용**: 데이터베이스는 Supabase를 사용하므로 로컬 PostgreSQL 설치가 필요하지 않습니다.

2. **로컬 개발**: Windows PowerShell 스크립트를 사용하여 모든 서비스를 쉽게 시작/종료할 수 있습니다.

3. **Redis 설치**: Windows에서 Redis를 설치하는 방법:
   - 옵션 1: https://github.com/microsoftarchive/redis/releases 에서 Windows용 Redis 다운로드
   - 옵션 2: WSL2를 통해 Linux용 Redis 설치
   - 옵션 3: Memurai (Windows용 Redis 호환 서버) 사용

4. **포트 충돌**: 다른 애플리케이션과 포트가 충돌하는 경우 환경 변수에서 포트를 변경할 수 있습니다.

5. **프로덕션 배포**: 프로덕션 환경에서는 클라우드 서비스를 사용하거나 별도의 서버에 배포해야 합니다.

6. **AI 위험도 분석 개선**: AI 위험도 분석 시스템의 문제점과 개선 방법은 [AI_RISK_ANALYSIS_IMPROVEMENT_GUIDE.md](./AI_RISK_ANALYSIS_IMPROVEMENT_GUIDE.md)를 참고하세요.

