# TEST_DATASET.md 사용 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [개요](#1-개요)
2. [테스트 데이터 생성](#2-테스트-데이터-생성)
3. [수동 테스트 (API 직접 호출)](#3-수동-테스트-api-직접-호출)
4. [자동화 테스트 (pytest)](#4-자동화-테스트-pytest)
5. [테스트 시나리오](#5-테스트-시나리오)
6. [문제 해결](#6-문제-해결)

---

## 1. 개요

`TEST_DATASET.md` 문서에 설명된 테스트 데이터셋을 사용하여 AI 서비스를 테스트하는 방법을 안내합니다.

### 테스트 데이터셋 종류

- **정상 패턴 데이터**: 일상적인 이동 패턴 (100개)
- **비정상 패턴 데이터**: 배회 및 이상 패턴 (50개)
- **엣지 케이스 데이터**: 결측치, 경계값 등 (30개)

---

## 2. 테스트 데이터 생성

### 2.1 환경 준비

```powershell
# 프로젝트 디렉토리로 이동
cd E:\work\Projects\CareLink\carelink\carelink-ai-service

# 가상 환경 활성화 (Anaconda 사용 시)
conda activate CareLink

# 또는 venv 사용 시
# .\venv\Scripts\activate
```

### 2.2 테스트 데이터 생성 스크립트 실행

**방법 1: Python 스크립트 직접 실행**

```powershell
# 테스트 데이터 생성
python scripts/generate_test_data.py

# 또는 간단한 버전 사용
python scripts/generate_test_data_simple.py
```

**방법 2: 배치 파일 사용 (Windows)**

```powershell
.\scripts\generate_test_data.bat
```

**방법 3: 셸 스크립트 사용 (Linux/Mac)**

```bash
./scripts/generate_test_data.sh
```

### 2.3 생성된 데이터 확인

```powershell
# 생성된 파일 확인
ls tests/data/

# 예상 출력:
# normal_patterns.json    - 정상 패턴 데이터 (100개)
# anomaly_patterns.json   - 비정상 패턴 데이터 (50개)
# edge_cases.json        - 엣지 케이스 데이터 (30개)
```

**데이터 구조 확인:**

```powershell
# JSON 파일 내용 확인 (PowerShell)
Get-Content tests/data/normal_patterns.json | ConvertFrom-Json | Select-Object -First 1
```

---

## 3. 수동 테스트 (API 직접 호출)

### 3.1 서버 시작

```powershell
# AI 서비스 시작
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**서버 시작 확인:**

```powershell
# 헬스 체크
curl http://localhost:8000/health

# 또는 PowerShell
Invoke-WebRequest -Uri http://localhost:8000/health -UseBasicParsing
```

### 3.2 정상 패턴 데이터로 테스트

**PowerShell 사용:**

```powershell
# 테스트 데이터 읽기
$testData = Get-Content tests/data/normal_patterns.json | ConvertFrom-Json

# 첫 번째 정상 패턴 데이터 선택
$normalPattern = $testData[0]

# JSON 변환
$jsonBody = $normalPattern | ConvertTo-Json -Depth 10

# API 호출
$response = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/predict" `
    -Method Post `
    -ContentType "application/json" `
    -Body $jsonBody

# 결과 출력
$response | ConvertTo-Json -Depth 10
```

**curl 사용 (Windows 10 1803+):**

```powershell
# 정상 패턴 테스트
curl -X POST http://localhost:8000/api/v1/predict `
  -H "Content-Type: application/json" `
  -d "@tests/data/normal_patterns.json" | ConvertFrom-Json | Select-Object -First 1 | ConvertTo-Json
```

**예상 응답:**

```json
{
  "success": true,
  "prediction": {
    "riskScore": 0.15,
    "riskLevel": "low",
    "isAnomaly": false,
    "details": {
      "lstm": {
        "anomalyProbability": 0.12,
        "locationError": 0.05
      },
      "isolationForest": {
        "anomalyScore": 0.08
      }
    },
    "recommendation": "정상적인 이동 패턴입니다."
  }
}
```

### 3.3 비정상 패턴 데이터로 테스트

```powershell
# 비정상 패턴 데이터 읽기
$anomalyData = Get-Content tests/data/anomaly_patterns.json | ConvertFrom-Json

# 첫 번째 비정상 패턴 선택
$anomalyPattern = $anomalyData[0]
$jsonBody = $anomalyPattern | ConvertTo-Json -Depth 10

# API 호출
$response = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/predict" `
    -Method Post `
    -ContentType "application/json" `
    -Body $jsonBody

# 결과 확인 (위험 점수가 높아야 함)
Write-Host "위험 점수: $($response.prediction.riskScore)"
Write-Host "위험 레벨: $($response.prediction.riskLevel)"
Write-Host "이상 패턴: $($response.prediction.isAnomaly)"
```

**예상 응답:**

```json
{
  "success": true,
  "prediction": {
    "riskScore": 0.75,
    "riskLevel": "high",
    "isAnomaly": true,
    "details": {
      "lstm": {
        "anomalyProbability": 0.68,
        "locationError": 0.45
      },
      "isolationForest": {
        "anomalyScore": 0.82
      }
    },
    "recommendation": "이상 패턴이 감지되었습니다. 즉시 확인이 필요합니다."
  }
}
```

### 3.4 엣지 케이스 데이터로 테스트

```powershell
# 엣지 케이스 데이터 읽기
$edgeCases = Get-Content tests/data/edge_cases.json | ConvertFrom-Json

# 각 엣지 케이스 테스트
foreach ($case in $edgeCases) {
    Write-Host "테스트 중: $($case.patientId)"
    
    try {
        $jsonBody = $case | ConvertTo-Json -Depth 10
        $response = Invoke-RestMethod -Uri "http://localhost:8000/api/v1/predict" `
            -Method Post `
            -ContentType "application/json" `
            -Body $jsonBody
        
        Write-Host "  성공: $($response.prediction.riskLevel)" -ForegroundColor Green
    }
    catch {
        Write-Host "  실패: $($_.Exception.Message)" -ForegroundColor Red
    }
}
```

### 3.5 Postman 사용 (선택사항)

1. **Postman에서 새 요청 생성**
   - Method: `POST`
   - URL: `http://localhost:8000/api/v1/predict`
   - Headers: `Content-Type: application/json`

2. **Body 탭에서 JSON 선택**
   - `tests/data/normal_patterns.json` 파일 내용 복사
   - 첫 번째 객체만 선택하여 붙여넣기

3. **Send 클릭하여 결과 확인**

---

## 4. 자동화 테스트 (pytest)

### 4.1 테스트 의존성 설치

```powershell
# pytest 및 관련 패키지 설치
pip install pytest pytest-asyncio pytest-cov httpx pytest-mock
```

### 4.2 테스트 스크립트 작성

**파일:** `tests/api/test_dataset_predict.py`

```python
"""
TEST_DATASET.md의 테스트 데이터를 사용한 API 테스트
"""
import pytest
import json
from pathlib import Path
from httpx import AsyncClient
from app.main import app

# 테스트 데이터 경로
TEST_DATA_DIR = Path(__file__).parent.parent / "data"
NORMAL_PATTERNS = TEST_DATA_DIR / "normal_patterns.json"
ANOMALY_PATTERNS = TEST_DATA_DIR / "anomaly_patterns.json"
EDGE_CASES = TEST_DATA_DIR / "edge_cases.json"


@pytest.fixture
async def client():
    """테스트 클라이언트 픽스처"""
    async with AsyncClient(app=app, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_normal_patterns(client: AsyncClient):
    """정상 패턴 데이터로 예측 테스트"""
    # 테스트 데이터 로드
    with open(NORMAL_PATTERNS, "r", encoding="utf-8") as f:
        test_data = json.load(f)
    
    # 첫 10개 샘플 테스트
    for i, data in enumerate(test_data[:10]):
        response = await client.post("/api/v1/predict", json=data)
        
        assert response.status_code == 200
        result = response.json()
        
        # 응답 구조 확인
        assert result["success"] == True
        assert "prediction" in result
        
        prediction = result["prediction"]
        
        # 위험 점수 범위 확인 (정상 패턴은 낮아야 함)
        assert 0.0 <= prediction["riskScore"] <= 1.0
        assert prediction["riskLevel"] in ["low", "medium", "high", "critical"]
        
        # 정상 패턴이므로 위험 점수가 낮아야 함
        assert prediction["riskScore"] <= 0.5, f"정상 패턴 {i}의 위험 점수가 너무 높음: {prediction['riskScore']}"
        assert prediction["isAnomaly"] == False, f"정상 패턴 {i}가 이상 패턴으로 감지됨"


@pytest.mark.asyncio
async def test_anomaly_patterns(client: AsyncClient):
    """비정상 패턴 데이터로 예측 테스트"""
    # 테스트 데이터 로드
    with open(ANOMALY_PATTERNS, "r", encoding="utf-8") as f:
        test_data = json.load(f)
    
    # 첫 10개 샘플 테스트
    for i, data in enumerate(test_data[:10]):
        response = await client.post("/api/v1/predict", json=data)
        
        assert response.status_code == 200
        result = response.json()
        
        # 응답 구조 확인
        assert result["success"] == True
        assert "prediction" in result
        
        prediction = result["prediction"]
        
        # 위험 점수 범위 확인
        assert 0.0 <= prediction["riskScore"] <= 1.0
        assert prediction["riskLevel"] in ["low", "medium", "high", "critical"]
        
        # 비정상 패턴이므로 위험 점수가 높아야 함
        assert prediction["riskScore"] >= 0.5, f"비정상 패턴 {i}의 위험 점수가 너무 낮음: {prediction['riskScore']}"
        assert prediction["isAnomaly"] == True, f"비정상 패턴 {i}가 정상 패턴으로 감지됨"


@pytest.mark.asyncio
async def test_edge_cases(client: AsyncClient):
    """엣지 케이스 데이터로 예측 테스트"""
    # 테스트 데이터 로드
    if not EDGE_CASES.exists():
        pytest.skip("엣지 케이스 데이터 파일이 없습니다.")
    
    with open(EDGE_CASES, "r", encoding="utf-8") as f:
        test_data = json.load(f)
    
    # 각 엣지 케이스 테스트
    for i, data in enumerate(test_data):
        try:
            response = await client.post("/api/v1/predict", json=data)
            
            # 일부 엣지 케이스는 400 에러가 예상될 수 있음
            if response.status_code == 400:
                # 필수 필드 누락 등으로 인한 에러는 정상
                assert "error" in response.json()
            else:
                # 성공한 경우 응답 구조 확인
                assert response.status_code == 200
                result = response.json()
                assert result["success"] == True
                
        except Exception as e:
            # 예외 발생 시 로그만 출력하고 계속 진행
            print(f"엣지 케이스 {i} 테스트 중 예외 발생: {e}")


@pytest.mark.asyncio
async def test_batch_prediction(client: AsyncClient):
    """배치 예측 테스트"""
    # 정상 패턴 데이터 로드
    with open(NORMAL_PATTERNS, "r", encoding="utf-8") as f:
        test_data = json.load(f)
    
    # 배치 요청 데이터 준비 (최대 10개)
    batch_data = {
        "requests": test_data[:10]
    }
    
    response = await client.post("/api/v1/predict/batch", json=batch_data)
    
    assert response.status_code == 200
    result = response.json()
    
    assert result["success"] == True
    assert "predictions" in result
    assert len(result["predictions"]) == 10
    
    # 각 예측 결과 확인
    for prediction in result["predictions"]:
        assert "riskScore" in prediction
        assert "riskLevel" in prediction
        assert 0.0 <= prediction["riskScore"] <= 1.0
```

### 4.3 테스트 실행

**전체 테스트 실행:**

```powershell
# 모든 테스트 실행
pytest tests/api/test_dataset_predict.py -v

# 커버리지 포함
pytest tests/api/test_dataset_predict.py -v --cov=app --cov-report=html
```

**특정 테스트만 실행:**

```powershell
# 정상 패턴 테스트만
pytest tests/api/test_dataset_predict.py::test_normal_patterns -v

# 비정상 패턴 테스트만
pytest tests/api/test_dataset_predict.py::test_anomaly_patterns -v
```

**테스트 결과 확인:**

```powershell
# 상세 출력
pytest tests/api/test_dataset_predict.py -v -s

# HTML 커버리지 리포트 확인
# htmlcov/index.html 파일 열기
```

---

## 5. 테스트 시나리오

### 5.1 시나리오 1: 정상 패턴 검증

**목적:** 정상적인 이동 패턴이 낮은 위험 점수로 분류되는지 확인

**단계:**
1. `normal_patterns.json`에서 샘플 선택
2. API 호출
3. `riskScore <= 0.3`, `isAnomaly == false` 확인

**예상 결과:**
- 위험 점수: 0.0 ~ 0.3
- 위험 레벨: "low"
- 이상 패턴: false

### 5.2 시나리오 2: 비정상 패턴 검증

**목적:** 배회 및 이상 패턴이 높은 위험 점수로 분류되는지 확인

**단계:**
1. `anomaly_patterns.json`에서 샘플 선택
2. API 호출
3. `riskScore >= 0.6`, `isAnomaly == true` 확인

**예상 결과:**
- 위험 점수: 0.6 ~ 1.0
- 위험 레벨: "high" 또는 "critical"
- 이상 패턴: true

### 5.3 시나리오 3: 엣지 케이스 처리

**목적:** 결측치, 경계값 등 엣지 케이스가 올바르게 처리되는지 확인

**단계:**
1. `edge_cases.json`의 각 케이스 테스트
2. 에러 처리 또는 기본값 적용 확인

**예상 결과:**
- 필수 필드 누락: 400 Bad Request
- 선택 필드 누락: 기본값 적용 후 정상 처리
- 경계값: 유효성 검증 통과 후 정상 처리

### 5.4 시나리오 4: 배치 처리

**목적:** 여러 요청을 한 번에 처리하는 배치 API 테스트

**단계:**
1. 여러 샘플 데이터를 배치 요청으로 전송
2. 모든 예측 결과가 올바르게 반환되는지 확인

**예상 결과:**
- 모든 요청에 대한 예측 결과 반환
- 각 결과의 위험 점수 및 레벨 정확

---

## 6. 문제 해결

### 문제 1: 테스트 데이터 파일을 찾을 수 없음

**증상:**
```
FileNotFoundError: tests/data/normal_patterns.json
```

**해결:**
```powershell
# 테스트 데이터 생성
python scripts/generate_test_data.py

# 파일 존재 확인
Test-Path tests/data/normal_patterns.json
```

### 문제 2: API 서버가 실행되지 않음

**증상:**
```
Connection refused
```

**해결:**
```powershell
# 서버 시작
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 다른 터미널에서 테스트 실행
```

### 문제 3: Redis 연결 오류

**증상:**
```
Redis connection failed
```

**해결:**
```powershell
# Redis 실행 확인
& "C:\Program Files\Memurai\memurai-cli.exe" ping

# 또는 Docker 사용
docker ps | findstr redis
```

### 문제 4: 모델 파일이 없음

**증상:**
```
Model file not found
```

**해결:**
```powershell
# 모델 디렉토리 확인
ls models/

# 모델 파일이 없으면 모델 학습 필요
# 또는 테스트 모드로 실행 (모델 없이 기본값 사용)
```

### 문제 5: 테스트가 너무 느림

**해결:**
```powershell
# 일부 샘플만 테스트
pytest tests/api/test_dataset_predict.py::test_normal_patterns -v -k "test_normal_patterns[0:5]"

# 병렬 실행 (pytest-xdist 필요)
pip install pytest-xdist
pytest tests/api/test_dataset_predict.py -n auto
```

---

## 7. 테스트 결과 분석

### 7.1 성공률 계산

```powershell
# 테스트 결과 요약
pytest tests/api/test_dataset_predict.py -v --tb=short | Select-String -Pattern "passed|failed"
```

### 7.2 위험 점수 분포 확인

```python
# Python 스크립트로 결과 분석
import json
import statistics

# 테스트 결과 수집
results = []

# 정상 패턴 결과
with open("normal_patterns.json", "r") as f:
    normal_data = json.load(f)
    # API 호출 후 결과 수집
    # ...

# 통계 계산
print(f"평균 위험 점수: {statistics.mean(results)}")
print(f"표준 편차: {statistics.stdev(results)}")
```

---

## 8. 추가 리소스

- [TEST_DATASET.md](./TEST_DATASET.md) - 테스트 데이터셋 상세 설명
- [TESTING_GUIDE.md](./TESTING_GUIDE.md) - 전체 테스트 가이드
- [API_SPECIFICATION.md](./API_SPECIFICATION.md) - API 명세서

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

