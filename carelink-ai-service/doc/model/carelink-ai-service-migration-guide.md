# CareLink AI Service 마이그레이션 가이드

## 목차

1. [개요](#개요)
2. [현재 구조 분석](#현재-구조-분석)
3. [마이그레이션 전 개선 사항](#마이그레이션-전-개선-사항)
4. [마이그레이션 대상 모듈](#마이그레이션-대상-모듈)
5. [단계별 마이그레이션 가이드](#단계별-마이그레이션-가이드)
6. [의존성 관리](#의존성-관리)
7. [데이터 마이그레이션](#데이터-마이그레이션)
8. [API 호환성 유지](#api-호환성-유지)
9. [테스트 전략](#테스트-전략)
10. [배포 및 운영](#배포-및-운영)

---

## 개요

### 목적

CareLink Standalone 프로젝트의 AI 학습, 평가, 데이터셋 관리 기능을 별도의 독립 서비스인 `carelink-ai-service`로 분리하여:

- **확장성**: AI 서비스의 독립적인 스케일링
- **유지보수성**: AI 관련 코드의 명확한 분리
- **재사용성**: 다른 프로젝트에서도 활용 가능
- **배포 독립성**: AI 서비스만 별도로 배포 및 업데이트 가능

### 마이그레이션 범위

- ✅ **포함**: 학습, 평가, 데이터셋 관리, 모델 관리
- ❌ **제외**: 예측 서비스 (실시간 예측은 메인 서비스에 유지), 이벤트 구독자

---

## 현재 구조 분석

### 1. 백엔드 구조

```
src/carelink_core/
├── api/v1/
│   ├── train.py          # 학습 API (마이그레이션 대상)
│   ├── evaluate.py       # 평가 API (마이그레이션 대상)
│   ├── datasets.py       # 데이터셋 API (마이그레이션 대상)
│   ├── models.py         # 모델 관리 API (마이그레이션 대상)
│   └── predict.py        # 예측 API (제외)
├── services/
│   ├── training.py       # 학습 서비스 (마이그레이션 대상)
│   ├── dataset.py        # 데이터셋 서비스 (마이그레이션 대상)
│   ├── preprocessing.py  # 전처리 서비스 (마이그레이션 대상)
│   └── prediction.py     # 예측 서비스 (제외)
├── models/
│   ├── lstm_model.py     # LSTM 모델 (마이그레이션 대상)
│   ├── isolation_forest.py  # Isolation Forest 모델 (마이그레이션 대상)
│   └── location_timeseries.py  # 시계열 모델 (마이그레이션 대상)
├── config.py             # 설정 (부분 마이그레이션)
└── main.py               # FastAPI 앱 (마이그레이션 대상)
```

### 2. 프론트엔드 구조

```
src/web_app/
├── app/
│   ├── ai-training/      # AI 학습 페이지
│   └── ai-evaluation/    # AI 평가 페이지
└── lib/
    └── api.ts            # API 클라이언트 (수정 필요)
```

### 3. 데이터 저장 구조

```
models/
├── datasets/             # 데이터셋 파일들
│   ├── {dataset_id}.json
│   └── metadata.json
├── training_jobs.json    # 학습 작업 상태
└── *.pth, *.pkl         # 학습된 모델 파일들
```

### 4. 주요 의존성

- **FastAPI**: 웹 프레임워크
- **PyTorch**: LSTM 모델 학습/예측
- **scikit-learn**: Isolation Forest, 메트릭 계산
- **numpy, pandas**: 데이터 처리
- **structlog**: 로깅

---

## 마이그레이션 전 개선 사항

### 1. 설정 관리 개선

**현재 문제점:**
- 설정이 `config.py`에 하드코딩되어 있음
- 환경별 설정 분리가 부족
- 데이터베이스 연결 정보가 설정에 포함됨

**개선 방안:**
```python
# carelink-ai-service/config.py
class AIServiceSettings(BaseSettings):
    # 서비스 식별
    service_name: str = "carelink-ai-service"
    service_version: str = "1.0.0"
    
    # 서버 설정
    host: str = "0.0.0.0"
    port: int = 3002  # 메인 서비스와 다른 포트
    
    # 모델 저장 경로
    model_storage_path: str = "./models"
    dataset_storage_path: str = "./data/datasets"
    
    # 데이터베이스 (선택적 - 메타데이터 저장용)
    database_url: Optional[str] = None
    use_database: bool = False  # 파일 기반 저장도 지원
    
    # 외부 서비스 연동
    main_service_url: str = "http://localhost:3001"  # 메인 서비스 URL
    api_key: Optional[str] = None  # 인증용
    
    # 학습 설정
    default_epochs: int = 100
    default_batch_size: int = 32
    default_learning_rate: float = 0.001
    
    # 리소스 제한
    max_concurrent_training_jobs: int = 2
    training_timeout: int = 3600  # 1시간
```

### 2. 데이터 저장 방식 개선

**현재 문제점:**
- 파일 기반 저장만 사용 (JSON 파일)
- 데이터 일관성 보장 어려움
- 동시성 문제 가능성

**개선 방안:**
- **옵션 A**: SQLite 데이터베이스 도입 (간단한 마이그레이션)
- **옵션 B**: PostgreSQL/Supabase 연동 (확장성)
- **옵션 C**: 하이브리드 (메타데이터는 DB, 실제 데이터는 파일)

```python
# 추천: 옵션 C (하이브리드)
class StorageService:
    """통합 저장 서비스"""
    
    def __init__(self, use_database: bool = False):
        self.use_database = use_database
        if use_database:
            self.db_client = DatabaseClient()
        self.file_storage = FileStorage()
    
    def save_dataset_metadata(self, dataset_id: str, metadata: Dict):
        if self.use_database:
            self.db_client.save_dataset_metadata(dataset_id, metadata)
        else:
            self.file_storage.save_metadata(dataset_id, metadata)
    
    def save_training_job(self, job_id: str, job_data: Dict):
        if self.use_database:
            self.db_client.save_training_job(job_id, job_data)
        else:
            self.file_storage.save_job(job_id, job_data)
```

### 3. API 버전 관리 개선

**현재 문제점:**
- API 버전 관리가 명확하지 않음
- 하위 호환성 고려 부족

**개선 방안:**
```python
# API 버전 명시적 관리
API_VERSION = "v1"
API_PREFIX = f"/api/{API_VERSION}"

# 버전별 라우터 분리
app.include_router(
    train.router, 
    prefix=f"/api/v1", 
    tags=["training"],
    deprecated=False  # 향후 v2로 마이그레이션 시 사용
)
```

### 4. 에러 처리 표준화

**현재 문제점:**
- 에러 응답 형식이 일관되지 않음
- 에러 코드 체계 부재

**개선 방안:**
```python
# 표준 에러 응답 형식
class APIErrorResponse(BaseModel):
    error_code: str
    message: str
    details: Optional[Dict] = None
    timestamp: str

# 에러 코드 정의
class ErrorCode:
    DATASET_NOT_FOUND = "DATASET_001"
    TRAINING_JOB_NOT_FOUND = "TRAINING_001"
    INVALID_HYPERPARAMETERS = "TRAINING_002"
    MODEL_LOAD_FAILED = "MODEL_001"
```

### 5. 로깅 및 모니터링 개선

**개선 방안:**
- 구조화된 로깅 강화
- 메트릭 수집 (Prometheus)
- 헬스 체크 엔드포인트 확장

```python
@app.get("/health")
async def health_check():
    """확장된 헬스 체크"""
    return {
        "status": "healthy",
        "service": "carelink-ai-service",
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
        }
    }
```

### 6. 의존성 주입 개선

**현재 문제점:**
- 전역 서비스 인스턴스 사용
- 테스트 어려움

**개선 방안:**
```python
# 의존성 주입 개선
from fastapi import Depends

def get_training_service(
    storage: StorageService = Depends(get_storage_service)
) -> TrainingService:
    return TrainingService(storage=storage)

def get_dataset_service(
    storage: StorageService = Depends(get_storage_service)
) -> DatasetService:
    return DatasetService(storage=storage)
```

---

## 마이그레이션 대상 모듈

### 1. 핵심 서비스 모듈

| 모듈 | 경로 | 마이그레이션 우선순위 | 비고 |
|------|------|---------------------|------|
| TrainingService | `services/training.py` | 🔴 높음 | 핵심 기능 |
| DatasetService | `services/dataset.py` | 🔴 높음 | 핵심 기능 |
| PreprocessingService | `services/preprocessing.py` | 🟡 중간 | 학습에 필요 |
| LocationDataset | `services/training.py` | 🟡 중간 | 내부 클래스 |

### 2. 모델 정의

| 모듈 | 경로 | 마이그레이션 우선순위 | 비고 |
|------|------|---------------------|------|
| LocationPatternLSTM | `models/lstm_model.py` | 🔴 높음 | LSTM 모델 |
| IsolationForestModel | `models/isolation_forest.py` | 🔴 높음 | IF 모델 |
| LocationTimeSeries | `models/location_timeseries.py` | 🟡 중간 | 전처리용 |

### 3. API 엔드포인트

| 모듈 | 경로 | 엔드포인트 | 마이그레이션 우선순위 |
|------|------|-----------|---------------------|
| train.py | `api/v1/train.py` | `/api/v1/train/*` | 🔴 높음 |
| evaluate.py | `api/v1/evaluate.py` | `/api/v1/evaluate/*` | 🔴 높음 |
| datasets.py | `api/v1/datasets.py` | `/api/v1/datasets/*` | 🔴 높음 |
| models.py | `api/v1/models.py` | `/api/v1/models/*` | 🟡 중간 |

### 4. 설정 및 유틸리티

| 모듈 | 경로 | 마이그레이션 우선순위 | 비고 |
|------|------|---------------------|------|
| config.py | `config.py` | 🟡 중간 | AI 서비스 관련 설정만 |
| main.py | `main.py` | 🔴 높음 | FastAPI 앱 진입점 |

---

## 단계별 마이그레이션 가이드

### Phase 1: 프로젝트 구조 준비

#### 1.1 새 프로젝트 생성

```bash
# 새 디렉토리 생성
mkdir carelink-ai-service
cd carelink-ai-service

# Python 프로젝트 초기화
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 기본 디렉토리 구조 생성
mkdir -p src/carelink_ai_service/{api/v1,services,models,config,storage}
mkdir -p tests
mkdir -p docs
```

#### 1.2 프로젝트 구조

```
carelink-ai-service/
├── src/
│   └── carelink_ai_service/
│       ├── __init__.py
│       ├── main.py                 # FastAPI 앱
│       ├── config.py               # 설정 관리
│       ├── api/
│       │   ├── __init__.py
│       │   └── v1/
│       │       ├── __init__.py
│       │       ├── train.py        # 학습 API
│       │       ├── evaluate.py     # 평가 API
│       │       ├── datasets.py     # 데이터셋 API
│       │       └── models.py       # 모델 관리 API
│       ├── services/
│       │   ├── __init__.py
│       │   ├── training.py        # 학습 서비스
│       │   ├── dataset.py         # 데이터셋 서비스
│       │   ├── preprocessing.py   # 전처리 서비스
│       │   └── storage.py         # 저장 서비스 (새로 추가)
│       ├── models/
│       │   ├── __init__.py
│       │   ├── lstm_model.py      # LSTM 모델
│       │   ├── isolation_forest.py # IF 모델
│       │   └── location_timeseries.py
│       └── storage/
│           ├── __init__.py
│           ├── file_storage.py    # 파일 기반 저장
│           └── database_storage.py # DB 기반 저장
├── tests/
│   ├── __init__.py
│   ├── test_training.py
│   ├── test_dataset.py
│   └── test_evaluation.py
├── docs/
│   └── api.md
├── requirements.txt
├── .env.example
├── .gitignore
└── README.md
```

### Phase 2: 핵심 모듈 마이그레이션

#### 2.1 모델 정의 마이그레이션

**작업 순서:**
1. `models/lstm_model.py` → `carelink_ai_service/models/lstm_model.py`
2. `models/isolation_forest.py` → `carelink_ai_service/models/isolation_forest.py`
3. `models/location_timeseries.py` → `carelink_ai_service/models/location_timeseries.py`

**수정 사항:**
- `from carelink_core.config` → `from carelink_ai_service.config`
- 모델 경로 설정을 환경 변수로 변경

#### 2.2 전처리 서비스 마이그레이션

**작업 순서:**
1. `services/preprocessing.py` → `carelink_ai_service/services/preprocessing.py`

**수정 사항:**
- 설정 의존성 제거 또는 환경 변수로 변경
- 독립적으로 동작하도록 수정

#### 2.3 데이터셋 서비스 마이그레이션

**작업 순서:**
1. `services/dataset.py` → `carelink_ai_service/services/dataset.py`

**수정 사항:**
- 저장 방식 추상화 (StorageService 사용)
- Supabase 의존성 제거 또는 선택적 사용
- 데이터셋 메타데이터 스키마 표준화

#### 2.4 학습 서비스 마이그레이션

**작업 순서:**
1. `services/training.py` → `carelink_ai_service/services/training.py`

**수정 사항:**
- 저장 서비스 주입 방식으로 변경
- 작업 상태 관리 개선
- 에러 처리 강화

### Phase 3: API 엔드포인트 마이그레이션

#### 3.1 학습 API 마이그레이션

**작업 순서:**
1. `api/v1/train.py` → `carelink_ai_service/api/v1/train.py`

**수정 사항:**
- 의존성 주입 개선
- 에러 응답 표준화
- API 버전 관리

**주요 엔드포인트:**
- `POST /api/v1/train` - 학습 시작
- `GET /api/v1/train/status/{job_id}` - 학습 상태 조회
- `GET /api/v1/train/jobs` - 학습 작업 목록
- `POST /api/v1/train/{job_id}/analyze` - 학습 결과 분석
- `POST /api/v1/train/suggest-config` - 재학습 설정 제안
- `POST /api/v1/train/retrain-with-suggestions` - 제안 기반 재학습

#### 3.2 평가 API 마이그레이션

**작업 순서:**
1. `api/v1/evaluate.py` → `carelink_ai_service/api/v1/evaluate.py`

**주요 엔드포인트:**
- `POST /api/v1/evaluate` - 모델 평가
- `POST /api/v1/evaluate/analyze` - 평가 결과 분석
- `POST /api/v1/evaluate/suggest-config` - 재학습 설정 제안

#### 3.3 데이터셋 API 마이그레이션

**작업 순서:**
1. `api/v1/datasets.py` → `carelink_ai_service/api/v1/datasets.py`

**주요 엔드포인트:**
- `GET /api/v1/datasets` - 데이터셋 목록
- `GET /api/v1/datasets/{dataset_id}` - 데이터셋 상세
- `POST /api/v1/datasets` - 데이터셋 생성
- `DELETE /api/v1/datasets/{dataset_id}` - 데이터셋 삭제
- `GET /api/v1/datasets/{dataset_id}/samples` - 샘플 데이터 조회

#### 3.4 모델 관리 API 마이그레이션

**작업 순서:**
1. `api/v1/models.py` → `carelink_ai_service/api/v1/models.py`

**주요 엔드포인트:**
- `GET /api/v1/models` - 모델 목록
- `GET /api/v1/models/{model_id}` - 모델 상세
- `DELETE /api/v1/models/{model_id}` - 모델 삭제

### Phase 4: FastAPI 앱 구성

#### 4.1 main.py 마이그레이션

```python
# carelink_ai_service/main.py
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from carelink_ai_service.config import settings
from carelink_ai_service.api.v1 import train, evaluate, datasets, models

@asynccontextmanager
async def lifespan(app: FastAPI):
    """애플리케이션 생명주기 관리"""
    # 시작 시
    logger.info("Starting CareLink AI Service", version=settings.service_version)
    
    # 초기화 작업
    await initialize_services()
    
    yield
    
    # 종료 시
    logger.info("Shutting down CareLink AI Service")
    await cleanup_services()

app = FastAPI(
    title="CareLink AI Service",
    version=settings.service_version,
    description="AI 모델 학습 및 평가 서비스",
    lifespan=lifespan,
)

# CORS 설정
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API 라우터 등록
app.include_router(train.router, prefix="/api/v1", tags=["training"])
app.include_router(evaluate.router, prefix="/api/v1/evaluate", tags=["evaluation"])
app.include_router(datasets.router, prefix="/api/v1", tags=["datasets"])
app.include_router(models.router, prefix="/api/v1", tags=["models"])

@app.get("/")
async def root():
    return {
        "service": "carelink-ai-service",
        "version": settings.service_version,
        "status": "running",
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "carelink-ai-service",
        "version": settings.service_version,
    }
```

### Phase 5: 프론트엔드 연동 수정

#### 5.1 API 클라이언트 수정

**작업 순서:**
1. `src/web_app/lib/api.ts` 수정

**수정 사항:**
```typescript
// 기존
const API_BASE_URL = "http://localhost:3001";

// 수정 후
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3001";
const AI_SERVICE_BASE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_BASE_URL || "http://localhost:3002";

// AI 서비스 전용 API 클라이언트
export const aiServiceApi = {
  train: async (...) => {
    const res = await fetchWithRetry(
      `${AI_SERVICE_BASE_URL}/api/v1/train`,
      ...
    );
  },
  evaluate: async (...) => {
    const res = await fetchWithRetry(
      `${AI_SERVICE_BASE_URL}/api/v1/evaluate`,
      ...
    );
  },
  // ...
};
```

#### 5.2 환경 변수 설정

```bash
# .env.local
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_AI_SERVICE_BASE_URL=http://localhost:3002
```

---

## 의존성 관리

### 1. requirements.txt 분리

**carelink-ai-service/requirements.txt:**
```txt
# FastAPI 및 웹 프레임워크
fastapi==0.104.1
uvicorn[standard]==0.24.0
pydantic==2.5.0
pydantic-settings==2.1.0

# AI/ML 라이브러리
torch==2.1.0
scikit-learn==1.3.2
numpy==1.24.3
pandas==2.1.3

# 데이터베이스 (선택적)
psycopg2-binary==2.9.9
sqlalchemy==2.0.23

# 유틸리티
python-dotenv==1.0.0
python-multipart==0.0.6

# 로깅 및 모니터링
structlog==23.2.0

# 테스트
pytest==7.4.3
pytest-asyncio==0.21.1
pytest-cov==4.1.0
```

### 2. 공통 의존성 관리

**옵션 A: 별도 패키지로 분리**
```
carelink-common/
├── carelink_common/
│   ├── models/          # 공통 모델 정의
│   ├── utils/           # 유틸리티 함수
│   └── types/           # 타입 정의
└── setup.py
```

**옵션 B: Git 서브모듈 사용**
```bash
git submodule add https://github.com/your-org/carelink-common.git
```

---

## 데이터 마이그레이션

### 1. 데이터셋 마이그레이션

#### 1.1 데이터셋 파일 마이그레이션

```python
# 마이그레이션 스크립트
def migrate_datasets(source_dir: Path, target_dir: Path):
    """데이터셋 파일 마이그레이션"""
    # 메타데이터 로드
    metadata_file = source_dir / "metadata.json"
    if metadata_file.exists():
        with open(metadata_file, "r") as f:
            datasets = json.load(f)
        
        # 각 데이터셋 파일 복사
        for dataset_id, metadata in datasets.items():
            source_file = source_dir / f"{dataset_id}.json"
            target_file = target_dir / f"{dataset_id}.json"
            
            if source_file.exists():
                shutil.copy2(source_file, target_file)
                logger.info(f"Migrated dataset: {dataset_id}")
```

#### 1.2 데이터셋 메타데이터 변환

```python
def convert_dataset_metadata(old_metadata: Dict) -> Dict:
    """기존 메타데이터를 새 형식으로 변환"""
    return {
        "id": old_metadata.get("id"),
        "name": old_metadata.get("name"),
        "created_at": old_metadata.get("created_at"),
        "config": old_metadata.get("config", {}),
        "statistics": old_metadata.get("statistics", {}),
        "splits": old_metadata.get("splits", {}),
        "file_path": old_metadata.get("file_path"),
        # 새 필드 추가
        "version": "1.0",
        "migrated_from": "carelink-standalone",
    }
```

### 2. 학습 작업 상태 마이그레이션

```python
def migrate_training_jobs(source_file: Path, target_storage: StorageService):
    """학습 작업 상태 마이그레이션"""
    if source_file.exists():
        with open(source_file, "r") as f:
            jobs = json.load(f)
        
        for job_id, job_data in jobs.items():
            # 작업 데이터 변환
            converted_job = convert_training_job(job_data)
            target_storage.save_training_job(job_id, converted_job)
            logger.info(f"Migrated training job: {job_id}")
```

### 3. 모델 파일 마이그레이션

```python
def migrate_models(source_dir: Path, target_dir: Path):
    """모델 파일 마이그레이션"""
    # .pth 파일 (LSTM 모델)
    for pth_file in source_dir.glob("*.pth"):
        target_file = target_dir / pth_file.name
        shutil.copy2(pth_file, target_file)
        logger.info(f"Migrated LSTM model: {pth_file.name}")
    
    # .pkl 파일 (Isolation Forest 모델)
    for pkl_file in source_dir.glob("*.pkl"):
        target_file = target_dir / pkl_file.name
        shutil.copy2(pkl_file, target_file)
        logger.info(f"Migrated IF model: {pkl_file.name}")
```

### 4. 마이그레이션 스크립트

```python
# scripts/migrate_data.py
#!/usr/bin/env python3
"""데이터 마이그레이션 스크립트"""

import argparse
from pathlib import Path
from carelink_ai_service.storage import FileStorage

def main():
    parser = argparse.ArgumentParser(description="Migrate data to carelink-ai-service")
    parser.add_argument("--source", required=True, help="Source data directory")
    parser.add_argument("--target", required=True, help="Target data directory")
    parser.add_argument("--dry-run", action="store_true", help="Dry run mode")
    
    args = parser.parse_args()
    
    source_dir = Path(args.source)
    target_dir = Path(args.target)
    target_dir.mkdir(parents=True, exist_ok=True)
    
    if args.dry_run:
        print("DRY RUN MODE - No files will be copied")
    
    # 데이터셋 마이그레이션
    migrate_datasets(
        source_dir / "datasets",
        target_dir / "datasets",
        dry_run=args.dry_run
    )
    
    # 학습 작업 마이그레이션
    migrate_training_jobs(
        source_dir / "training_jobs.json",
        target_dir,
        dry_run=args.dry_run
    )
    
    # 모델 파일 마이그레이션
    migrate_models(
        source_dir,
        target_dir / "models",
        dry_run=args.dry_run
    )

if __name__ == "__main__":
    main()
```

---

## API 호환성 유지

### 1. API 엔드포인트 호환성

**전략:**
- 기존 API 엔드포인트 경로 유지
- 요청/응답 형식 유지
- 점진적 개선 (새 기능은 새 엔드포인트로 추가)

**예시:**
```python
# 기존 엔드포인트 유지
@router.post("/api/v1/train")
async def train_model(...):
    # 기존 로직 유지
    pass

# 새 기능은 새 엔드포인트로 추가
@router.post("/api/v1/train/v2")
async def train_model_v2(...):
    # 개선된 로직
    pass
```

### 2. 에러 응답 호환성

```python
# 기존 형식 유지
try:
    # ...
except HTTPException as e:
    raise HTTPException(
        status_code=e.status_code,
        detail=e.detail
    )

# 새 형식도 지원 (선택적)
class ErrorResponse(BaseModel):
    error_code: str
    message: str
    details: Optional[Dict] = None
```

### 3. 버전 관리

```python
# API 버전 헤더 지원
@app.middleware("http")
async def version_middleware(request: Request, call_next):
    version = request.headers.get("X-API-Version", "v1")
    response = await call_next(request)
    response.headers["X-API-Version"] = version
    return response
```

---

## 테스트 전략

### 1. 단위 테스트

```python
# tests/test_training_service.py
import pytest
from carelink_ai_service.services.training import TrainingService
from carelink_ai_service.storage import FileStorage

@pytest.fixture
def training_service():
    storage = FileStorage(base_path="./test_models")
    return TrainingService(storage=storage)

def test_train_model(training_service):
    # 테스트 로직
    pass
```

### 2. 통합 테스트

```python
# tests/test_api_integration.py
from fastapi.testclient import TestClient
from carelink_ai_service.main import app

client = TestClient(app)

def test_train_endpoint():
    response = client.post("/api/v1/train", json={
        "model_type": "lstm",
        "dataset_id": "test-dataset",
        "epochs": 10,
    })
    assert response.status_code == 200
```

### 3. 마이그레이션 검증 테스트

```python
# tests/test_migration.py
def test_dataset_migration():
    """데이터셋 마이그레이션 검증"""
    # 기존 데이터셋 로드
    old_datasets = load_old_datasets()
    
    # 새 서비스에서 로드
    new_datasets = load_new_datasets()
    
    # 검증
    assert len(old_datasets) == len(new_datasets)
    for old_id, old_data in old_datasets.items():
        new_data = new_datasets[old_id]
        assert old_data["name"] == new_data["name"]
```

---

## 배포 및 운영

### 1. Docker 컨테이너화

**Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

# 의존성 설치
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 애플리케이션 복사
COPY src/ ./src/
COPY models/ ./models/
COPY data/ ./data/

# 환경 변수
ENV PYTHONPATH=/app
ENV MODEL_PATH=/app/models
ENV DATASET_PATH=/app/data/datasets

# 포트 노출
EXPOSE 3002

# 실행
CMD ["uvicorn", "carelink_ai_service.main:app", "--host", "0.0.0.0", "--port", "3002"]
```

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  ai-service:
    build: .
    ports:
      - "3002:3002"
    environment:
      - MODEL_PATH=/app/models
      - DATASET_PATH=/app/data/datasets
      - USE_DATABASE=false
    volumes:
      - ./models:/app/models
      - ./data:/app/data
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3002/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

### 2. 환경 변수 설정

**.env.example:**
```bash
# 서비스 설정
SERVICE_NAME=carelink-ai-service
SERVICE_VERSION=1.0.0
HOST=0.0.0.0
PORT=3002

# 저장 경로
MODEL_STORAGE_PATH=./models
DATASET_STORAGE_PATH=./data/datasets

# 데이터베이스 (선택적)
USE_DATABASE=false
DATABASE_URL=

# 외부 서비스
MAIN_SERVICE_URL=http://localhost:3001

# 로깅
LOG_LEVEL=INFO

# CORS
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
```

### 3. 배포 체크리스트

- [ ] 데이터 마이그레이션 완료
- [ ] API 호환성 검증 완료
- [ ] 단위 테스트 통과
- [ ] 통합 테스트 통과
- [ ] 성능 테스트 완료
- [ ] 문서화 완료
- [ ] 모니터링 설정 완료
- [ ] 백업 전략 수립

### 4. 롤백 전략

```python
# 버전 관리
# 각 배포마다 버전 태그
# 문제 발생 시 이전 버전으로 롤백

# 데이터 백업
# 마이그레이션 전 전체 백업
# 롤백 시 백업에서 복원
```

---

## 마이그레이션 체크리스트

### Phase 1: 준비
- [ ] 새 프로젝트 구조 생성
- [ ] 의존성 정의
- [ ] 설정 파일 작성
- [ ] 기본 FastAPI 앱 구성

### Phase 2: 모듈 마이그레이션
- [ ] 모델 정의 마이그레이션
- [ ] 전처리 서비스 마이그레이션
- [ ] 데이터셋 서비스 마이그레이션
- [ ] 학습 서비스 마이그레이션

### Phase 3: API 마이그레이션
- [ ] 학습 API 마이그레이션
- [ ] 평가 API 마이그레이션
- [ ] 데이터셋 API 마이그레이션
- [ ] 모델 관리 API 마이그레이션

### Phase 4: 데이터 마이그레이션
- [ ] 데이터셋 파일 마이그레이션
- [ ] 학습 작업 상태 마이그레이션
- [ ] 모델 파일 마이그레이션
- [ ] 메타데이터 변환

### Phase 5: 프론트엔드 연동
- [ ] API 클라이언트 수정
- [ ] 환경 변수 설정
- [ ] 테스트 및 검증

### Phase 6: 배포
- [ ] Docker 이미지 빌드
- [ ] 배포 환경 설정
- [ ] 모니터링 설정
- [ ] 문서화 완료

---

## 예상 이슈 및 해결 방안

### 1. 의존성 충돌

**문제:** 메인 서비스와 AI 서비스의 의존성 버전 충돌

**해결:**
- 독립적인 가상 환경 사용
- Docker 컨테이너로 완전 분리
- 의존성 버전 명시적 관리

### 2. 데이터 동기화

**문제:** 두 서비스 간 데이터 동기화 필요

**해결:**
- 이벤트 기반 동기화 (Redis Pub/Sub)
- 주기적 동기화 작업
- API를 통한 데이터 조회

### 3. 네트워크 지연

**문제:** 서비스 간 통신으로 인한 지연

**해결:**
- 비동기 통신 사용
- 캐싱 전략 도입
- 연결 풀링

### 4. 인증 및 보안

**문제:** 서비스 간 인증 필요

**해결:**
- API 키 기반 인증
- JWT 토큰 사용
- 서비스 간 신뢰 관계 설정

---

## 참고 자료

- FastAPI 공식 문서: https://fastapi.tiangolo.com/
- PyTorch 문서: https://pytorch.org/docs/
- Docker 문서: https://docs.docker.com/
- 마이크로서비스 아키텍처 패턴: https://microservices.io/patterns/

---

## 결론

이 가이드를 따라 단계적으로 마이그레이션을 진행하면, AI 학습 관련 기능을 독립적인 서비스로 성공적으로 분리할 수 있습니다. 각 단계마다 충분한 테스트와 검증을 수행하여 안정적인 마이그레이션을 보장하세요.

