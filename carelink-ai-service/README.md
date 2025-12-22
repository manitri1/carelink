# CareLink AI Service

AI 배회 패턴 분석 시스템 (F3)

## 개요

CareLink AI Service는 치매 환자의 위치 데이터를 분석하여 비정상적인 배회 패턴을 감지하고 실종 위험을 예측하는 AI 기반 서비스입니다.

## 주요 기능

- **LSTM/GRU 기반 시계열 분석**: 환자의 이동 패턴 학습 및 예측
- **Isolation Forest 기반 이상 탐지**: 비정상 패턴 감지
- **실시간 위험 점수 계산**: 위치 데이터 수신 시 즉시 위험 점수 계산 (지연 ≤ 1.5초)
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 이벤트 구독 및 발행

## 기술 스택

- **프레임워크**: FastAPI (Python 3.10+)
- **AI/ML**: PyTorch, scikit-learn
- **데이터 처리**: pandas, numpy
- **데이터베이스**: PostgreSQL (Supabase) - 읽기 전용
- **이벤트 버스**: Redis Pub/Sub

## 프로젝트 구조

```
carelink-ai-service/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI 애플리케이션
│   ├── config.py            # 설정 관리
│   ├── api/
│   │   ├── errors.py        # 에러 처리 표준화
│   │   └── v1/
│   │       ├── predict.py   # 예측 API
│   │       ├── models.py    # 모델 정보 API
│   │       ├── train.py     # 학습 API
│   │       ├── datasets.py  # 데이터셋 관리 API
│   │       └── evaluate.py  # 평가 API
│   ├── models/
│   │   ├── lstm_model.py    # LSTM 모델
│   │   └── isolation_forest.py  # Isolation Forest 모델
│   ├── services/
│   │   ├── prediction.py    # 예측 서비스
│   │   ├── preprocessing.py # 데이터 전처리
│   │   ├── training.py      # 학습 서비스
│   │   ├── dataset.py       # 데이터셋 서비스
│   │   ├── evaluation.py    # 평가 서비스
│   │   └── event_subscriber.py  # 이벤트 구독자
│   └── storage/
│       ├── __init__.py      # 저장 서비스 인터페이스
│       ├── file_storage.py  # 파일 기반 저장
│       └── storage_service.py  # 통합 저장 서비스
├── requirements.txt
├── Dockerfile
├── .env.example
└── README.md
```

## 📚 문서

- [빠른 시작 가이드](./doc/QUICK_START.md)
- [실행 가이드](./doc/RUNNING_GUIDE.md)
- [API 명세서](./doc/API_SPECIFICATION.md)
- [시스템 개요](./doc/SYSTEM_OVERVIEW.md)
- [테스트 데이터셋 가이드](./doc/TEST_DATASET.md)
- [테스트 데이터셋 사용 가이드](./doc/TEST_DATASET_USAGE.md) ⭐ **새로 추가**
- [테스트 보고서](./doc/TEST_REPORT.md) ⭐ **새로 추가** - 테스트 개요, 방법, 결과, 분석 및 개선점
- [테스트 가이드](./doc/TESTING_GUIDE.md)

## 설치 및 실행

### 1. 의존성 설치

```bash
pip install -r requirements.txt
```

### 2. 환경 변수 설정

`.env.example`을 참고하여 `.env` 파일을 생성하고 설정합니다.

```bash
cp .env.example .env
# .env 파일 편집
```

### 3. 개발 서버 실행

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 3001
```

### 4. Docker로 실행

```bash
docker build -t carelink-ai-service .
docker run -p 3001:3001 --env-file .env carelink-ai-service
```

## API 엔드포인트

### 예측 API

**POST** `/api/v1/predict`

위치 데이터를 기반으로 위험 점수를 계산합니다.

**요청 예시:**
```json
{
  "patientId": "patient-uuid",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:30:00Z"
  },
  "includeHistory": true
}
```

**응답 예시:**
```json
{
  "success": true,
  "prediction": {
    "riskScore": 0.65,
    "riskLevel": "high",
    "isAnomaly": true,
    "details": {
      "lstm": {
        "patternProb": {
          "normal": 0.35,
          "anomaly": 0.65
        },
        "locationError": 125.5
      },
      "isolationForest": {
        "anomalyScore": 0.72,
        "isAnomaly": true
      }
    },
    "recommendation": {
      "action": "보호자에게 즉시 알림",
      "message": "비정상적인 이동 패턴이 감지되었습니다."
    }
  }
}
```

### 모델 정보 API

**GET** `/api/v1/models`

현재 사용 중인 AI 모델들의 정보를 조회합니다.

**GET** `/api/v1/models/{model_id}`

특정 모델의 상세 정보를 조회합니다.

**DELETE** `/api/v1/models/{model_id}`

특정 모델을 삭제합니다.

### 학습 API

**POST** `/api/v1/train`

모델 학습을 시작합니다.

**GET** `/api/v1/train/{job_id}`

학습 작업의 현재 상태를 조회합니다.

**GET** `/api/v1/train/{job_id}/metrics`

학습 작업의 상세 메트릭을 조회합니다.

**GET** `/api/v1/train`

모든 학습 작업 목록을 조회합니다.

**POST** `/api/v1/train/{job_id}/analyze`

학습 결과를 분석하여 개선 방안을 제안합니다.

**POST** `/api/v1/train/suggest-config`

재학습 설정을 제안합니다.

### 데이터셋 관리 API

**GET** `/api/v1/datasets`

모든 데이터셋의 목록을 조회합니다.

**GET** `/api/v1/datasets/{dataset_id}`

특정 데이터셋의 상세 정보를 조회합니다.

**POST** `/api/v1/datasets`

새로운 데이터셋을 생성합니다.

**DELETE** `/api/v1/datasets/{dataset_id}`

특정 데이터셋을 삭제합니다.

**GET** `/api/v1/datasets/{dataset_id}/samples`

데이터셋의 샘플 데이터를 조회합니다.

### 평가 API

**POST** `/api/v1/evaluate`

모델 평가를 실행합니다.

**POST** `/api/v1/evaluate/analyze`

평가 결과를 분석합니다.

**POST** `/api/v1/evaluate/suggest-config`

재학습 설정을 제안합니다.

### 헬스 체크

**GET** `/health`

서비스 상태를 확인합니다. 컴포넌트별 헬스 체크 및 메트릭 정보를 포함합니다.

**응답 예시:**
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

## 이벤트 구독

서비스는 Redis Pub/Sub을 통해 다음 이벤트를 구독합니다:

- `location.received`: 위치 데이터 수신 이벤트

다음 이벤트를 발행합니다:

- `ai.prediction`: AI 예측 결과 이벤트

## 모델 학습

모델 학습은 API를 통해 수행할 수 있습니다. 자세한 내용은 [API 명세서](./doc/CARELINK_API_SPECIFICATION.md)를 참조하세요.

## 테스트

```bash
pytest tests/
```

## 테스트

### 테스트 실행

```bash
# 전체 테스트 실행
pytest

# 커버리지 포함
pytest --cov=app --cov-report=html

# 특정 테스트만 실행
pytest tests/unit/
pytest tests/integration/
pytest tests/api/
```

### 테스트 스크립트 사용

**Linux/Mac:**
```bash
chmod +x scripts/run_tests.sh
./scripts/run_tests.sh
```

**Windows:**
```bash
scripts\run_tests.bat
```

### Makefile 사용

```bash
# 전체 테스트
make test

# 단위 테스트만
make test-unit

# 커버리지 포함
make test-cov
```

자세한 내용은 [테스트 가이드](./doc/TESTING_GUIDE.md)를 참조하세요.

## 참고 문서

### 프로젝트 문서
- [빠른 시작 가이드](./doc/QUICK_START.md) - 5분 안에 시작하기
- [실행 가이드](./doc/RUNNING_GUIDE.md) - 상세한 실행 방법
- [테스트 가이드](./doc/TESTING_GUIDE.md) - 테스트 작성 및 실행

### 시스템 문서
- [시스템 개요 및 상세 설명](./doc/SYSTEM_OVERVIEW.md) - 시스템 아키텍처 및 컴포넌트 상세 설명
- [API 명세서 및 데이터 형식](./doc/API_SPECIFICATION.md) - API 엔드포인트 및 입출력 데이터 형식
- [테스트 데이터셋 가이드](./doc/TEST_DATASET.md) - 테스트 데이터 생성 및 사용 가이드

### 환경 설정
- [Anaconda 환경 설정 가이드](../doc/ANACONDA_ENVIRONMENT_GUIDE.md) - Anaconda를 사용한 가상 환경 설정 및 테스트 가이드

### 설계 문서
- [AI 배회 패턴 분석 시스템 설계](../doc/AI_WANDERING_PATTERN_DESIGN.md)
- [마이크로서비스 아키텍처 계획](../doc/MICROSERVICES_ARCHITECTURE_PLAN.md)

## 라이선스

Copyright (c) 2025 CareLink Development Team

