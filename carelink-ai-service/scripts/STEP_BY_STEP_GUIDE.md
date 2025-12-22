# CareLink AI Service 단계별 실행 가이드

**가상환경:** CareLink  
**Python 버전:** 3.12+  
**작성일:** 2025-11-17

---

## 📋 목차

1. [환경 설정](#1-환경-설정)
2. [데이터 준비](#2-데이터-준비)
3. [모델 학습](#3-모델-학습)
4. [모델 테스트](#4-모델-테스트)
5. [모델 평가](#5-모델-평가)
6. [문제 해결](#6-문제-해결)

---

## 1. 환경 설정

### 1.1 가상환경 활성화

**Windows (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; CareLink\Scripts\activate
```

**Windows (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate.bat
```

**한 줄 명령어 (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && CareLink\Scripts\activate.bat
```

**Linux/Mac (Bash):**
```bash
cd /path/to/carelink-ai-service && source CareLink/bin/activate
```

### 1.2 환경 확인

```bash
python scripts/verify_environment.py
```

**한 줄 명령어:**
```bash
python scripts/verify_environment.py
```

**확인 사항:**
- ✓ Python 버전: 3.12+
- ✓ 필수 패키지 설치 확인
- ✓ 프로젝트 구조 확인
- ✓ 모델 파일 확인
- ✓ 데이터 파일 확인

### 1.3 필수 패키지 설치 (필요시)

```bash
pip install -r requirements.txt
```

**한 줄 명령어:**
```bash
pip install -r requirements.txt
```

---

## 2. 데이터 준비

### 2.1 학습 데이터 생성

**모든 패턴 타입 생성:**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

**한 줄 명령어:**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

**개별 패턴 생성:**
```bash
# 정상 패턴만
python scripts/generate_training_data.py --type normal --count 200 --sequence-length 60 --output-dir data/train

# 비정상 패턴만
python scripts/generate_training_data.py --type anomaly --count 100 --sequence-length 60 --output-dir data/train

# 배회 패턴만
python scripts/generate_training_data.py --type wandering --count 50 --sequence-length 60 --output-dir data/train
```

### 2.2 데이터 전처리 및 분할

```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format json
```

**한 줄 명령어:**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format json
```

### 2.3 생성된 데이터 확인

```bash
python scripts/check_training_data.py
```

**한 줄 명령어:**
```bash
python scripts/check_training_data.py
```

---

## 3. 모델 학습

### 3.1 Isolation Forest 모델 학습

```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256
```

**한 줄 명령어:**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256
```

**기본 옵션 (간단):**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models
```

### 3.2 LSTM 모델 학습

**기본 학습:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16 --learning-rate 0.001
```

**한 줄 명령어:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16 --learning-rate 0.001
```

**고급 옵션 (Early Stopping 포함):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

**한 줄 명령어:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

---

## 4. 모델 테스트

### 4.1 간단한 통합 테스트

```bash
python scripts/simple_test.py
```

**한 줄 명령어:**
```bash
python scripts/simple_test.py
```

### 4.2 모델 정확도 테스트

**Isolation Forest만:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**한 줄 명령어:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**LSTM만 (PyTorch 정상 작동 시):**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model lstm
```

**모든 모델:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model both
```

### 4.3 전체 테스트 실행

```bash
python scripts/run_all_tests.py
```

**한 줄 명령어:**
```bash
python scripts/run_all_tests.py
```

### 4.4 단위 테스트 (pytest)

**전처리 서비스만:**
```bash
python -m pytest tests/unit/test_preprocessing.py -v --tb=short
```

**한 줄 명령어:**
```bash
python -m pytest tests/unit/test_preprocessing.py -v --tb=short
```

---

## 5. 모델 평가

### 5.1 정확도 리포트 확인

```bash
cat results/accuracy_report.json
```

**Windows PowerShell:**
```powershell
Get-Content results/accuracy_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
Get-Content results/accuracy_report.json
```

---

## 6. 문제 해결

### 6.1 가상환경이 활성화되지 않는 경우

**PowerShell 실행 정책 문제:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**한 줄 명령어:**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 6.2 NumPy 버전 호환성 문제

**증상:** `ValueError: numpy.dtype size changed`

**해결:**
```bash
pip uninstall numpy scikit-learn -y
pip install "numpy<2.0" "scikit-learn>=1.3.0"
```

**한 줄 명령어:**
```bash
pip uninstall numpy scikit-learn -y && pip install "numpy<2.0" "scikit-learn>=1.3.0"
```

### 6.3 PyTorch DLL 문제

**증상:** `OSError: [WinError 1114] DLL 초기화 루틴을 실행할 수 없습니다`

**해결 방법 1: Visual C++ Redistributable 설치**
- https://aka.ms/vs/17/release/vc_redist.x64.exe 다운로드 및 설치

**해결 방법 2: PyTorch 재설치**
```bash
pip uninstall torch -y
pip install torch --index-url https://download.pytorch.org/whl/cpu
```

**한 줄 명령어:**
```bash
pip uninstall torch -y && pip install torch --index-url https://download.pytorch.org/whl/cpu
```

### 6.4 패키지 누락 문제

**필수 패키지 일괄 설치:**
```bash
pip install fastapi uvicorn structlog pydantic pydantic-settings pytest pytest-asyncio httpx
```

**한 줄 명령어:**
```bash
pip install fastapi uvicorn structlog pydantic pydantic-settings pytest pytest-asyncio httpx
```

---

## 📝 전체 워크플로우 (한 줄씩)

### 전체 프로세스 실행 (순서대로)

```bash
# 1. 가상환경 활성화
cd E:\work\Projects\CareLink\carelink\carelink-ai-service && CareLink\Scripts\activate

# 2. 환경 확인
python scripts/verify_environment.py

# 3. 학습 데이터 생성
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train

# 4. 데이터 전처리
python scripts/prepare_training_data.py --input data/train --output data/processed --format json

# 5. Isolation Forest 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models

# 6. LSTM 학습 (선택적)
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16

# 7. 테스트 실행
python scripts/simple_test.py

# 8. 정확도 테스트
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest

# 9. 전체 테스트
python scripts/run_all_tests.py
```

---

## 🔍 빠른 참조

### 주요 스크립트 위치

- `scripts/verify_environment.py` - 환경 확인
- `scripts/generate_training_data.py` - 학습 데이터 생성
- `scripts/prepare_training_data.py` - 데이터 전처리
- `scripts/train_isolation_forest.py` - Isolation Forest 학습
- `scripts/train_lstm.py` - LSTM 학습
- `scripts/simple_test.py` - 간단한 테스트
- `scripts/test_model_accuracy.py` - 정확도 테스트
- `scripts/run_all_tests.py` - 전체 테스트

### 주요 디렉토리

- `data/train/` - 원본 학습 데이터
- `data/processed/` - 전처리된 데이터
- `models/` - 학습된 모델 파일
- `results/` - 테스트 결과 및 리포트

---

## 📚 관련 문서

- [모델 학습 가이드](../doc/model/TRAINING_GUIDE.md)
- [모델 테스트 가이드](../doc/model/TESTING_GUIDE.md)
- [모델 평가 가이드](../doc/model/EVALUATION_GUIDE.md)
- [모델 개선 가이드](../doc/model/IMPROVEMENT_GUIDE.md)

---

**마지막 업데이트:** 2025-11-17
