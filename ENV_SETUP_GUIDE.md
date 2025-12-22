# 환경 변수 설정 가이드

## 📋 개요

CareLink 마이크로서비스를 실행하기 위해 필요한 환경 변수 파일들을 설정하는 방법입니다.

## 🔧 설정 방법

### 방법 1: 자동 설정 스크립트 사용 (권장)

```powershell
cd carelink
powershell -ExecutionPolicy Bypass -File scripts/setup-env.ps1
```

스크립트가 다음 파일들을 자동으로 생성합니다:
- `.env.shared`
- `carelink-ai-service/.env`
- `carelink-geofencing-service/.env.local`
- `carelink-emergency-service/.env.local`

### 방법 2: 수동 설정

#### 1단계: 공통 환경 변수 파일 생성

루트 디렉토리(`carelink/`)에 `.env.shared` 파일을 생성하고 다음 내용을 입력:

```env
# Redis (이벤트 버스)
# 로컬 개발: redis://localhost:6379
# Docker 환경: redis://redis:6379
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스 (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# 로깅
LOG_LEVEL=INFO

# 관제센터 API (Emergency Service용)
CONTROL_CENTER_API_URL=https://api.control-center.example.com
CONTROL_CENTER_API_KEY=your-control-center-api-key
```

#### 2단계: AI Service 환경 변수 파일 생성

`carelink-ai-service/.env` 파일을 생성하고 다음 내용을 입력:

```env
# 서비스 식별
SERVICE_NAME=carelink-ai-service
SERVICE_VERSION=1.0.0

# 애플리케이션 설정
APP_NAME=CareLink AI Service
APP_VERSION=1.0.0
PORT=3001
HOST=0.0.0.0
DEBUG=false

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스 (Supabase)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# 모델 저장 경로
MODEL_STORAGE_PATH=./models
DATASET_STORAGE_PATH=./data/datasets

# AI 모델 설정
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

# 로깅
LOG_LEVEL=INFO
```

#### 3단계: Geo-fencing Service 환경 변수 파일 생성

`carelink-geofencing-service/.env.local` 파일을 생성하고 다음 내용을 입력:

```env
# 애플리케이션 설정
APP_NAME=CareLink Geo-fencing Service
APP_VERSION=1.0.0
PORT=3002

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# Geo-fencing 설정
GEOFENCE_BUFFER_DISTANCE=10
MAX_RESPONSE_TIME=2

# 로깅
LOG_LEVEL=INFO
```

#### 4단계: Emergency Service 환경 변수 파일 생성

`carelink-emergency-service/.env.local` 파일을 생성하고 다음 내용을 입력:

```env
# 애플리케이션 설정
APP_NAME=CareLink Emergency Service
APP_VERSION=1.0.0
PORT=3003

# Redis (이벤트 버스)
REDIS_URL=redis://localhost:6379
REDIS_DB=0

# 데이터베이스 (Supabase)
DATABASE_URL=postgresql://user:password@host:port/database
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-supabase-anon-key

# 관제센터 API
CONTROL_CENTER_API_URL=https://api.control-center.example.com
CONTROL_CENTER_API_KEY=your-control-center-api-key

# 자동 신고 설정
AUTO_REPORT_ENABLED=true
AUTO_REPORT_RISK_THRESHOLD=0.8

# 로깅
LOG_LEVEL=INFO
```

## 🔑 Supabase 키 찾기

Supabase 프로젝트의 URL과 API 키를 찾는 방법:

1. [Supabase 대시보드](https://supabase.com) 접속
2. 프로젝트 선택
3. Settings → API 메뉴로 이동
4. 다음 정보 확인:
   - **Project URL**: `SUPABASE_URL`에 사용
   - **anon public key**: `SUPABASE_KEY`에 사용

자세한 내용은 [SUPABASE_KEYS_GUIDE.md](./SUPABASE_KEYS_GUIDE.md)를 참조하세요.

## 🐳 Docker 환경 설정

Docker Compose를 사용하는 경우, Redis URL을 다음과 같이 변경:

```env
# .env.shared 또는 각 서비스의 .env 파일에서
REDIS_URL=redis://redis:6379
```

Docker 네트워크 내에서 서비스 이름(`redis`)을 사용합니다.

## ✅ 확인 방법

환경 변수 파일이 올바르게 생성되었는지 확인:

```powershell
# Windows PowerShell
Test-Path .env.shared
Test-Path carelink-ai-service\.env
Test-Path carelink-geofencing-service\.env.local
Test-Path carelink-emergency-service\.env.local
```

모든 파일이 `True`를 반환하면 설정이 완료된 것입니다.

## ⚠️ 주의사항

1. **보안**: `.env` 파일은 절대 Git에 커밋하지 마세요. 이미 `.gitignore`에 포함되어 있습니다.

2. **민감한 정보**: API 키, 비밀번호 등은 안전하게 관리하세요.

3. **환경별 설정**: 개발/스테이징/프로덕션 환경별로 다른 값을 사용하세요.

## 📝 다음 단계

환경 변수 설정이 완료되면:

1. Redis 설정 확인
2. 서비스 시작: `scripts/start-all.bat`
3. 헬스 체크: `scripts/health-check.bat`

## 🆘 문제 해결

### 환경 변수가 로드되지 않는 경우

1. 파일 이름 확인:
   - AI Service: `.env` (`.env.local` 아님)
   - Geo-fencing/Emergency Service: `.env.local`

2. 파일 위치 확인:
   - 각 서비스의 루트 디렉토리에 있어야 합니다.

3. 파일 인코딩 확인:
   - UTF-8 인코딩으로 저장되어야 합니다.

### Supabase 연결 실패

1. `SUPABASE_URL`이 올바른지 확인 (끝에 `/` 없어야 함)
2. `SUPABASE_KEY`가 anon public key인지 확인
3. Supabase 프로젝트가 활성화되어 있는지 확인

