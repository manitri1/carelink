# 모델 테스트 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [개요](#개요)
2. [테스트 데이터 준비](#테스트-데이터-준비)
3. [단위 테스트](#단위-테스트)
4. [통합 테스트](#통합-테스트)
5. [성능 테스트](#성능-테스트)
6. [테스트 실행](#테스트-실행)
7. [테스트 결과 분석](#테스트-결과-분석)

---

## 개요

이 가이드는 학습된 모델을 테스트하고 검증하는 방법을 설명합니다.

### 테스트 유형

1. **단위 테스트**: 개별 모델의 기능 테스트
2. **통합 테스트**: 전체 예측 파이프라인 테스트
3. **성능 테스트**: 모델 성능 지표 측정
4. **부하 테스트**: 대량 데이터 처리 테스트

---

## 테스트 데이터 준비

### 1. 테스트 데이터셋 구조

```
data/
├── test/
│   ├── normal/          # 정상 패턴 테스트 데이터
│   ├── anomaly/         # 비정상 패턴 테스트 데이터
│   ├── edge_cases/     # 엣지 케이스 데이터
│   └── synthetic/       # 합성 테스트 데이터
```

### 2. 테스트 데이터 생성

**Windows (PowerShell):**
```powershell
# 정상 패턴 테스트 데이터 생성
python scripts/generate_test_data.py --type normal --count 100 --output data/test/normal/test_normal.json

# 비정상 패턴 테스트 데이터 생성
python scripts/generate_test_data.py --type anomaly --count 50 --output data/test/anomaly/test_anomaly.json

# 엣지 케이스 데이터 생성
python scripts/generate_test_data.py --type edge_case --count 30 --output data/test/edge_cases/test_edge.json
```

**Linux/Mac (Bash):**
```bash
# 정상 패턴 테스트 데이터 생성
python scripts/generate_test_data.py --type normal --count 100 --output data/test/normal/test_normal.json

# 비정상 패턴 테스트 데이터 생성
python scripts/generate_test_data.py --type anomaly --count 50 --output data/test/anomaly/test_anomaly.json

# 엣지 케이스 데이터 생성
python scripts/generate_test_data.py --type edge_case --count 30 --output data/test/edge_cases/test_edge.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_test_data.py --type normal --count 100 --output data/test/normal/test_normal.json; python scripts/generate_test_data.py --type anomaly --count 50 --output data/test/anomaly/test_anomaly.json; python scripts/generate_test_data.py --type edge_case --count 30 --output data/test/edge_cases/test_edge.json
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_test_data.py --type normal --count 100 --output data/test/normal/test_normal.json && python scripts/generate_test_data.py --type anomaly --count 50 --output data/test/anomaly/test_anomaly.json && python scripts/generate_test_data.py --type edge_case --count 30 --output data/test/edge_cases/test_edge.json
```

### 3. 테스트 데이터 검증

**Windows (PowerShell):**
```powershell
# 데이터 형식 검증
python scripts/validate_test_data.py --data-dir data/test/ --check-format --check-missing
```

**Linux/Mac (Bash):**
```bash
# 데이터 형식 검증
python scripts/validate_test_data.py --data-dir data/test/ --check-format --check-missing
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/validate_test_data.py --data-dir data/test/ --check-format --check-missing && echo "데이터 검증 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/validate_test_data.py --data-dir data/test/ --check-format --check-missing && echo "데이터 검증 완료"
```

---

## 단위 테스트

### 1. LSTM 모델 테스트

#### 테스트 스크립트

```python
# tests/unit/test_lstm_model.py
import pytest
import torch
from app.models.lstm_model import LocationPatternLSTM, LSTMPredictor

def test_lstm_forward():
    """LSTM 모델 forward pass 테스트"""
    model = LocationPatternLSTM(
        input_dim=8,
        hidden_dim=128,
        num_layers=2,
    )
    
    # 더미 입력 생성
    batch_size = 1
    sequence_length = 60
    input_dim = 8
    x = torch.randn(batch_size, sequence_length, input_dim)
    
    # Forward pass
    location_pred, pattern_prob = model(x)
    
    # 검증
    assert location_pred.shape == (batch_size, 2)  # [위도, 경도]
    assert pattern_prob.shape == (batch_size, 2)  # [정상, 비정상]
    assert torch.allclose(pattern_prob.sum(dim=1), torch.ones(batch_size))  # 확률 합 = 1

def test_lstm_predictor():
    """LSTM 예측기 테스트"""
    predictor = LSTMPredictor()
    
    # 전처리된 데이터
    processed_data = {
        "features": torch.randn(60, 8).numpy(),
        "dataframe": pd.DataFrame({
            "latitude": [37.5665] * 60,
            "longitude": [126.9780] * 60,
        }),
    }
    
    # 예측 수행
    result = await predictor.predict(processed_data)
    
    # 검증
    assert "patternProb" in result
    assert "locationError" in result
    assert len(result["patternProb"]) == 2
```

#### 실행

**Windows (PowerShell):**
```powershell
# LSTM 모델 단위 테스트
pytest tests/unit/test_lstm_model.py -v
```

**Linux/Mac (Bash):**
```bash
# LSTM 모델 단위 테스트
pytest tests/unit/test_lstm_model.py -v
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/unit/test_lstm_model.py -v && echo "LSTM 모델 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/unit/test_lstm_model.py -v && echo "LSTM 모델 테스트 완료"
```

### 2. Isolation Forest 모델 테스트

```python
# tests/unit/test_isolation_forest.py
import pytest
from app.models.isolation_forest import IsolationForestPredictor
import pandas as pd

def test_isolation_forest_predictor():
    """Isolation Forest 예측기 테스트"""
    predictor = IsolationForestPredictor()
    
    # 전처리된 데이터
    processed_data = {
        "dataframe": pd.DataFrame({
            "speed": [1.0, 1.2, 1.5] * 20,
            "distance": [10.0, 12.0, 15.0] * 20,
            "heading": [45.0, 50.0, 55.0] * 20,
            "timestamp": pd.date_range("2025-11-15", periods=60, freq="5s"),
        }),
    }
    
    # 예측 수행
    result = await predictor.predict(processed_data)
    
    # 검증
    assert "anomalyScore" in result
    assert "isAnomaly" in result
    assert 0.0 <= result["anomalyScore"] <= 1.0
    assert isinstance(result["isAnomaly"], bool)
```

#### 실행

**Windows (PowerShell):**
```powershell
# Isolation Forest 모델 단위 테스트
pytest tests/unit/test_isolation_forest.py -v
```

**Linux/Mac (Bash):**
```bash
# Isolation Forest 모델 단위 테스트
pytest tests/unit/test_isolation_forest.py -v
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/unit/test_isolation_forest.py -v && echo "Isolation Forest 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/unit/test_isolation_forest.py -v && echo "Isolation Forest 테스트 완료"
```

---

## 통합 테스트

### 1. 예측 파이프라인 테스트

```python
# tests/integration/test_prediction_pipeline.py
import pytest
from app.services.prediction import PredictionService
from app.services.preprocessing import PreprocessingService

@pytest.mark.asyncio
async def test_prediction_pipeline():
    """전체 예측 파이프라인 테스트"""
    prediction_service = PredictionService()
    preprocessing_service = PreprocessingService()
    
    # 테스트 데이터
    patient_id = "test-patient-001"
    current_location = {
        "latitude": 37.5665,
        "longitude": 126.9780,
        "timestamp": "2025-11-15T10:30:00Z",
        "accuracy": 10.0,
    }
    history = [
        {
            "latitude": 37.5660 + i * 0.0001,
            "longitude": 126.9775 + i * 0.0001,
            "timestamp": f"2025-11-15T10:{29-i//12}:{59-i%60:02d}Z",
            "accuracy": 10.0,
        }
        for i in range(59)
    ]
    
    # 예측 수행
    result = await prediction_service.predict(
        patient_id=patient_id,
        current_location=current_location,
        history=history,
    )
    
    # 검증
    assert result["success"] is True
    assert "prediction" in result
    assert 0.0 <= result["prediction"]["riskScore"] <= 1.0
    assert result["prediction"]["riskLevel"] in ["low", "medium", "high", "critical"]
```

#### 실행

**Windows (PowerShell):**
```powershell
# 통합 테스트 실행
pytest tests/integration/ -v
```

**Linux/Mac (Bash):**
```bash
# 통합 테스트 실행
pytest tests/integration/ -v
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/integration/ -v && echo "통합 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/integration/ -v && echo "통합 테스트 완료"
```

### 2. API 엔드포인트 테스트

**Windows (PowerShell):**
```powershell
# API 테스트 실행
pytest tests/api/ -v

# 특정 API 테스트
pytest tests/api/test_predict.py -v
```

**Linux/Mac (Bash):**
```bash
# API 테스트 실행
pytest tests/api/ -v

# 특정 API 테스트
pytest tests/api/test_predict.py -v
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/api/ -v && echo "API 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/api/ -v && echo "API 테스트 완료"
```

---

## 성능 테스트

### 1. 정확도 테스트

**Windows (PowerShell):**
```powershell
# 정확도 테스트 스크립트 실행
python scripts/test_model_accuracy.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/accuracy_report.json
```

**Linux/Mac (Bash):**
```bash
# 정확도 테스트 스크립트 실행
python scripts/test_model_accuracy.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/accuracy_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/test_model_accuracy.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/accuracy_report.json && echo "정확도 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/test_model_accuracy.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/accuracy_report.json && echo "정확도 테스트 완료"
```

### 2. 응답 시간 테스트

**Windows (PowerShell):**
```powershell
# 응답 시간 테스트
python scripts/test_response_time.py --num-requests 100 --concurrent 10 --output results/response_time_report.json
```

**Linux/Mac (Bash):**
```bash
# 응답 시간 테스트
python scripts/test_response_time.py --num-requests 100 --concurrent 10 --output results/response_time_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/test_response_time.py --num-requests 100 --concurrent 10 --output results/response_time_report.json && echo "응답 시간 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/test_response_time.py --num-requests 100 --concurrent 10 --output results/response_time_report.json && echo "응답 시간 테스트 완료"
```

### 3. 부하 테스트

**Windows (PowerShell):**
```powershell
# 부하 테스트
python scripts/test_load.py --num-requests 1000 --concurrent 50 --output results/load_test_report.json
```

**Linux/Mac (Bash):**
```bash
# 부하 테스트
python scripts/test_load.py --num-requests 1000 --concurrent 50 --output results/load_test_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/test_load.py --num-requests 1000 --concurrent 50 --output results/load_test_report.json && echo "부하 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/test_load.py --num-requests 1000 --concurrent 50 --output results/load_test_report.json && echo "부하 테스트 완료"
```

---

## 테스트 실행

**⚠️ 중요: 모든 명령어는 CareLink 가상환경에서 실행해야 합니다.**

### 1. 간단한 통합 테스트 (권장)

**Windows (PowerShell):**
```powershell
python scripts/simple_test.py
```

**Linux/Mac (Bash):**
```bash
python scripts/simple_test.py
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/simple_test.py && echo "통합 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/simple_test.py && echo "통합 테스트 완료"
```

### 2. 모델 정확도 테스트

**Windows (PowerShell):**
```powershell
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**Linux/Mac (Bash):**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest && echo "정확도 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest && echo "정확도 테스트 완료"
```

### 3. 전체 테스트 실행

**Windows (PowerShell):**
```powershell
python scripts/run_all_tests.py
```

**Linux/Mac (Bash):**
```bash
python scripts/run_all_tests.py
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/run_all_tests.py && echo "전체 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/run_all_tests.py && echo "전체 테스트 완료"
```

### 4. pytest 단위 테스트 (선택)

**Windows (PowerShell):**
```powershell
# 전처리 서비스 테스트만 (PyTorch 불필요)
pytest tests/unit/test_preprocessing.py -v

# Isolation Forest 테스트만
pytest tests/unit/test_isolation_forest.py -v
```

**Linux/Mac (Bash):**
```bash
# 전처리 서비스 테스트만 (PyTorch 불필요)
pytest tests/unit/test_preprocessing.py -v

# Isolation Forest 테스트만
pytest tests/unit/test_isolation_forest.py -v
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/unit/test_preprocessing.py -v --tb=short && echo "단위 테스트 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/unit/test_preprocessing.py -v --tb=short && echo "단위 테스트 완료"
```

**주의:** `pytest tests/ -v`는 `conftest.py`가 PyTorch를 로드하려고 시도하므로 실패할 수 있습니다.

---

## 테스트 결과 분석

### 1. 테스트 리포트 생성

**Windows (PowerShell):**
```powershell
# HTML 리포트 생성
pytest tests/ --html=results/test_report.html --self-contained-html

# JSON 리포트 생성
pytest tests/ --json-report --json-report-file=results/test_report.json
```

**Linux/Mac (Bash):**
```bash
# HTML 리포트 생성
pytest tests/ --html=results/test_report.html --self-contained-html

# JSON 리포트 생성
pytest tests/ --json-report --json-report-file=results/test_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
pytest tests/ --html=results/test_report.html --self-contained-html && echo "리포트 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/ --html=results/test_report.html --self-contained-html && echo "리포트 생성 완료"
```

### 2. 성능 메트릭 분석

**Windows (PowerShell):**
```powershell
# 성능 메트릭 분석 스크립트
python scripts/analyze_test_results.py --test-results results/test_report.json --output results/analysis_report.md
```

**Linux/Mac (Bash):**
```bash
# 성능 메트릭 분석 스크립트
python scripts/analyze_test_results.py --test-results results/test_report.json --output results/analysis_report.md
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/analyze_test_results.py --test-results results/test_report.json --output results/analysis_report.md && echo "메트릭 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/analyze_test_results.py --test-results results/test_report.json --output results/analysis_report.md && echo "메트릭 분석 완료"
```

### 3. 시각화

**Windows (PowerShell):**
```powershell
# 테스트 결과 시각화
python scripts/visualize_test_results.py --test-results results/test_report.json --output results/visualization.png
```

**Linux/Mac (Bash):**
```bash
# 테스트 결과 시각화
python scripts/visualize_test_results.py --test-results results/test_report.json --output results/visualization.png
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/visualize_test_results.py --test-results results/test_report.json --output results/visualization.png && echo "시각화 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/visualize_test_results.py --test-results results/test_report.json --output results/visualization.png && echo "시각화 완료"
```

---

## 테스트 체크리스트

### 모델 기능 테스트

- [ ] LSTM 모델 forward pass 정상 동작
- [ ] Isolation Forest 예측 정상 동작
- [ ] 전처리 서비스 정상 동작
- [ ] 예측 서비스 통합 테스트 통과

### 성능 테스트

- [ ] 정확도 ≥ 93%
- [ ] 정밀도 ≥ 90%
- [ ] 재현율 ≥ 95%
- [ ] F1 Score ≥ 0.93
- [ ] False Positive Rate ≤ 10%

### 응답 시간 테스트

- [ ] 단일 요청 응답 시간 ≤ 1.5초
- [ ] 동시 100개 요청 처리 가능
- [ ] 메모리 사용량 정상 범위

### 엣지 케이스 테스트

- [ ] 결측 데이터 처리
- [ ] 경계값 처리
- [ ] 빈 데이터 처리
- [ ] 잘못된 형식 데이터 처리

---

## 다음 단계

테스트가 완료되면 다음 단계를 진행하세요:

1. [모델 개선 가이드](./IMPROVEMENT_GUIDE.md) - 테스트 결과 기반 모델 개선
2. [성능 평가 가이드](./EVALUATION_GUIDE.md) - 상세 성능 평가 및 분석

---

## 참고 자료

- [테스트 가이드](../TESTING_GUIDE.md)
- [테스트 데이터셋 가이드](../TEST_DATASET.md)
- [시스템 개요](../SYSTEM_OVERVIEW.md)

