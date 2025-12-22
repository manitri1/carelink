# CareLink AI Service 테스트 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 환경 설정](#1-테스트-환경-설정)
2. [테스트 구조](#2-테스트-구조)
3. [단위 테스트](#3-단위-테스트)
4. [통합 테스트](#4-통합-테스트)
5. [API 테스트](#5-api-테스트)
6. [모델 테스트](#6-모델-테스트)
7. [성능 테스트](#7-성능-테스트)
8. [테스트 실행](#8-테스트-실행)
9. [문제 해결](#9-문제-해결)

---

## 1. 테스트 환경 설정

### 1.1 필수 요구사항

- Python 3.10 이상
- pip (Python 패키지 관리자)
- Redis (이벤트 버스 테스트용)
- PostgreSQL 또는 Supabase (데이터베이스 테스트용)

### 1.2 테스트 의존성 설치

```bash
cd carelink-ai-service

# 테스트 의존성 설치
pip install -r requirements.txt
pip install pytest pytest-asyncio pytest-cov httpx pytest-mock
```

### 1.3 테스트 환경 변수 설정

`.env.test` 파일 생성:

```env
# 테스트 환경 설정
APP_NAME=CareLink AI Service (Test)
APP_VERSION=1.0.0
DEBUG=true

# 서버
HOST=127.0.0.1
PORT=8001

# 데이터베이스 (테스트용)
DATABASE_URL=postgresql://test:test@localhost:5432/carelink_test
SUPABASE_URL=https://test-project.supabase.co
SUPABASE_KEY=test-supabase-key

# Redis (테스트용)
REDIS_URL=redis://localhost:6379/1
REDIS_DB=1

# AI 모델
MODEL_PATH=./models
LSTM_MODEL_PATH=./models/location_pattern_lstm.pth
ISOLATION_FOREST_MODEL_PATH=./models/wandering_anomaly_detector.pkl
MODEL_VERSION=1.0.0

# 예측 설정
SEQUENCE_LENGTH=60
FEATURE_DIM=8
PREDICTION_TIMEOUT=1.5

# 로깅
LOG_LEVEL=DEBUG
```

### 1.4 테스트 데이터베이스 준비

**옵션 1: 로컬 PostgreSQL**

**Windows:**

```powershell
# PostgreSQL이 설치되어 있는 경우
# psql 경로 확인 필요 (보통 C:\Program Files\PostgreSQL\<version>\bin\)
& "C:\Program Files\PostgreSQL\15\bin\psql.exe" -U postgres -c "CREATE DATABASE carelink_test;"

# 또는 pgAdmin 사용
# pgAdmin에서 새 데이터베이스 생성: carelink_test
```

**Linux/Mac:**

```bash
# PostgreSQL 데이터베이스 생성
createdb carelink_test

# 또는 psql 사용
psql -U postgres -c "CREATE DATABASE carelink_test;"
```

**옵션 2: Supabase 테스트 프로젝트**

- Supabase에서 별도의 테스트 프로젝트 생성
- 테스트용 API 키 발급

### 1.5 Redis 실행

**Windows:**

```powershell
# Docker 사용 (권장)
docker run -d -p 6379:6379 --name redis-test redis:alpine

# WSL2 사용
wsl redis-server

# Windows용 Redis 설치 후
redis-server.exe
```

**Linux/Mac:**

```bash
# Docker로 Redis 실행
docker run -d -p 6379:6379 redis:alpine

# 또는 로컬 Redis 실행
redis-server
```

---

## 2. 테스트 구조

```
carelink-ai-service/
├── app/
│   ├── api/
│   ├── models/
│   ├── services/
│   └── ...
├── tests/
│   ├── __init__.py
│   ├── conftest.py              # pytest 설정 및 픽스처
│   ├── unit/
│   │   ├── test_preprocessing.py
│   │   ├── test_lstm_model.py
│   │   └── test_isolation_forest.py
│   ├── integration/
│   │   ├── test_prediction_pipeline.py
│   │   └── test_event_subscriber.py
│   ├── api/
│   │   ├── test_predict.py
│   │   └── test_models.py
│   └── performance/
│       └── test_latency.py
└── doc/
    └── TESTING_GUIDE.md
```

---

## 3. 단위 테스트

### 3.1 데이터 전처리 테스트

**파일:** `tests/unit/test_preprocessing.py`

**테스트 항목:**
- 결측치 보정
- 특징 추출
- 데이터 정규화
- 시계열 데이터 변환

**예시:**
```python
import pytest
from app.services.preprocessing import PreprocessingService

def test_fill_missing_values():
    """결측치 보정 테스트"""
    service = PreprocessingService()
    # 테스트 구현
    pass

def test_feature_extraction():
    """특징 추출 테스트"""
    service = PreprocessingService()
    # 테스트 구현
    pass
```

### 3.2 LSTM 모델 테스트

**파일:** `tests/unit/test_lstm_model.py`

**테스트 항목:**
- 모델 로딩
- Forward pass
- 위치 예측
- 패턴 분류

### 3.3 Isolation Forest 테스트

**파일:** `tests/unit/test_isolation_forest.py`

**테스트 항목:**
- 모델 로딩
- 이상 탐지
- 특징 추출

---

## 4. 통합 테스트

### 4.1 예측 파이프라인 테스트

**파일:** `tests/integration/test_prediction_pipeline.py`

**테스트 항목:**
- 전체 예측 파이프라인 (전처리 → LSTM → Isolation Forest → 위험 점수)
- 데이터 흐름 검증
- 에러 처리

### 4.2 이벤트 구독자 테스트

**파일:** `tests/integration/test_event_subscriber.py`

**테스트 항목:**
- Redis 연결
- 이벤트 구독
- 이벤트 처리
- 이벤트 발행

---

## 5. API 테스트

### 5.1 예측 API 테스트

**파일:** `tests/api/test_predict.py`

**테스트 항목:**
- POST /api/v1/predict
- 요청 검증
- 응답 형식
- 에러 처리

**예시:**
```python
import pytest
from httpx import AsyncClient
from app.main import app

@pytest.mark.asyncio
async def test_predict_api():
    """예측 API 테스트"""
    async with AsyncClient(app=app, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/predict",
            json={
                "patientId": "test-patient-id",
                "location": {
                    "latitude": 37.5665,
                    "longitude": 126.9780,
                    "timestamp": "2025-11-15T10:30:00Z"
                }
            }
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "prediction" in data
        assert 0 <= data["prediction"]["riskScore"] <= 1
```

### 5.2 모델 정보 API 테스트

**파일:** `tests/api/test_models.py`

**테스트 항목:**
- GET /api/v1/models
- 응답 형식
- 모델 정보 정확성

---

## 6. 모델 테스트

### 6.1 모델 성능 테스트

**파일:** `tests/performance/test_model_performance.py`

**테스트 항목:**
- 정확도 (Accuracy) ≥ 93%
- 정밀도 (Precision) ≥ 90%
- 재현율 (Recall) ≥ 95%
- False Positive Rate ≤ 10%

**예시:**
```python
def test_model_accuracy():
    """모델 정확도 검증"""
    # 테스트 데이터셋 로드
    # 예측 수행
    # 정확도 계산
    accuracy = calculate_accuracy(predictions, labels)
    assert accuracy >= 0.93, f"Accuracy {accuracy} is below 0.93"
```

### 6.2 응답 시간 테스트

**파일:** `tests/performance/test_latency.py`

**테스트 항목:**
- 예측 응답 시간 ≤ 1.5초
- 동시 요청 처리

---

## 7. 성능 테스트

### 7.1 부하 테스트

**도구:** Locust 또는 Apache Bench

**목표:**
- 동시 처리 능력: ≥ 100 req/s
- 응답 시간: ≤ 1.5초 (p95)

**예시 (Locust):**
```python
from locust import HttpUser, task, between

class AIServiceUser(HttpUser):
    wait_time = between(1, 3)
    
    @task
    def predict(self):
        self.client.post(
            "/api/v1/predict",
            json={
                "patientId": "test-patient",
                "location": {
                    "latitude": 37.5665,
                    "longitude": 126.9780,
                    "timestamp": "2025-11-15T10:30:00Z"
                }
            }
        )
```

---

## 8. 테스트 실행

### 8.1 전체 테스트 실행

**Windows (PowerShell/CMD):**

```powershell
# 모든 테스트 실행
pytest

# 커버리지 포함
pytest --cov=app --cov-report=html

# 특정 테스트 파일 실행
pytest tests\unit\test_preprocessing.py

# 특정 테스트 함수 실행
pytest tests\unit\test_preprocessing.py::test_fill_missing_values
```

**Linux/Mac:**

```bash
# 모든 테스트 실행
pytest

# 커버리지 포함
pytest --cov=app --cov-report=html

# 특정 테스트 파일 실행
pytest tests/unit/test_preprocessing.py

# 특정 테스트 함수 실행
pytest tests/unit/test_preprocessing.py::test_fill_missing_values
```

**참고:** Windows에서는 경로 구분자로 백슬래시(`\`)를 사용할 수 있지만, 슬래시(`/`)도 작동합니다.

### 8.2 테스트 카테고리별 실행

**Windows:**

```powershell
# 단위 테스트만
pytest tests\unit\

# 통합 테스트만
pytest tests\integration\

# API 테스트만
pytest tests\api\

# 성능 테스트만
pytest tests\performance\
```

**Linux/Mac:**

```bash
# 단위 테스트만
pytest tests/unit/

# 통합 테스트만
pytest tests/integration/

# API 테스트만
pytest tests/api/

# 성능 테스트만
pytest tests/performance/
```

### 8.3 테스트 옵션

```bash
# 상세 출력
pytest -v

# 매우 상세한 출력
pytest -vv

# 실패한 테스트만 재실행
pytest --lf

# 실패한 테스트부터 실행
pytest --ff

# 병렬 실행 (pytest-xdist 필요)
pytest -n auto
```

### 8.4 CI/CD 통합

**GitHub Actions 예시:**

```yaml
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-python@v4
        with:
          python-version: '3.10'
      - name: Install dependencies
        run: |
          pip install -r requirements.txt
          pip install pytest pytest-asyncio pytest-cov
      - name: Run tests
        run: pytest --cov=app --cov-report=xml
      - name: Upload coverage
        uses: codecov/codecov-action@v3
```

---

## 9. 문제 해결

### 9.1 일반적인 문제

#### 문제 1: Redis 연결 실패

**증상:**
```
[Geo-fencing Worker] Failed to start: Error connecting to Redis
```

**해결 방법:**
1. Redis가 실행 중인지 확인: `redis-cli ping`
2. Redis URL 확인: `.env` 파일의 `REDIS_URL` 확인
3. 방화벽 설정 확인

#### 문제 2: 모델 파일 없음

**증상:**
```
FileNotFoundError: Model file not found
```

**해결 방법:**
1. 모델 파일이 `models/` 디렉토리에 있는지 확인
2. 학습되지 않은 모델 사용 시 경고 메시지 확인 (정상 동작)
3. 테스트용 모의 모델 사용

#### 문제 3: 데이터베이스 연결 실패

**증상:**
```
Error: Supabase URL and Key must be set
```

**해결 방법:**
1. `.env` 파일에 `SUPABASE_URL`과 `SUPABASE_KEY` 설정
2. Supabase 프로젝트가 활성화되어 있는지 확인

### 9.2 테스트 디버깅

**Windows/Linux/Mac (동일):**

```bash
# 상세한 에러 메시지 출력
pytest -vv --tb=short

# 실패한 테스트의 전체 트레이스백
pytest --tb=long

# 첫 번째 실패에서 중단
pytest -x

# 로그 출력 활성화
pytest --log-cli-level=DEBUG
```

**Windows 특화:**

```powershell
# PowerShell에서 출력 리다이렉션
pytest -vv 2>&1 | Tee-Object -FilePath test-output.txt

# UTF-8 인코딩 설정 (한글 출력 시)
$env:PYTHONIOENCODING="utf-8"
pytest -vv
```

---

## 10. 테스트 체크리스트

### 개발 전
- [ ] 테스트 환경 설정 완료
- [ ] 테스트 의존성 설치 완료
- [ ] 테스트 데이터베이스 준비 완료
- [ ] Redis 실행 중

### 개발 중
- [ ] 단위 테스트 작성
- [ ] 통합 테스트 작성
- [ ] API 테스트 작성
- [ ] 테스트 커버리지 80% 이상

### 배포 전
- [ ] 모든 테스트 통과
- [ ] 성능 테스트 통과
- [ ] 모델 성능 검증 완료
- [ ] CI/CD 파이프라인 통과

---

## 11. 참고 자료

- [pytest 공식 문서](https://docs.pytest.org/)
- [FastAPI 테스트 가이드](https://fastapi.tiangolo.com/tutorial/testing/)
- [PyTorch 모델 테스트](https://pytorch.org/docs/stable/testing.html)

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

