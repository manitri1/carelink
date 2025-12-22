# 모델 학습 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [개요](#개요)
2. [환경 설정](#환경-설정)
3. [데이터 준비](#데이터-준비)
   - [학습 데이터 생성](#학습-데이터-생성-스크립트-사용-권장)
   - [데이터 전처리 및 분할](#데이터-전처리-및-분할)
4. [모델 학습](#모델-학습)
5. [학습 모니터링](#학습-모니터링)
6. [모델 저장](#모델-저장)
7. [문제 해결](#문제-해결)

---

## 개요

이 가이드는 CareLink AI Service의 LSTM 및 Isolation Forest 모델을 학습하는 방법을 설명합니다.

### 학습 대상 모델

1. **LSTM 모델** (`LocationPatternLSTM`)
   - 시계열 위치 데이터 패턴 학습
   - 위치 예측 및 패턴 분류

2. **Isolation Forest 모델**
   - 비정상 배회 패턴 감지
   - 이상 탐지

---

## 환경 설정

### 1. 가상환경 활성화

**⚠️ 중요: 모든 명령어는 CareLink 가상환경에서 실행해야 합니다.**

**Windows (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate
```

**Windows (CMD):**
```cmd
cd E:\work\Projects\CareLink\carelink\carelink-ai-service
CareLink\Scripts\activate.bat
```

**Linux/Mac (Bash):**
```bash
cd carelink/carelink-ai-service
source CareLink/bin/activate
```

**한 줄 명령어 (PowerShell):**
```powershell
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; CareLink\Scripts\activate; python scripts/verify_environment.py
```

**한 줄 명령어 (Bash):**
```bash
cd carelink/carelink-ai-service && source CareLink/bin/activate && python scripts/verify_environment.py
```

### 2. 환경 검증

**Windows (PowerShell):**
```powershell
python scripts/verify_environment.py
```

**Linux/Mac (Bash):**
```bash
python scripts/verify_environment.py
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/verify_environment.py && echo "환경 확인 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/verify_environment.py && echo "환경 확인 완료"
```

### 3. 필수 패키지 확인

환경 검증 스크립트가 자동으로 확인합니다. 누락된 패키지가 있으면 설치하세요:

**Windows (PowerShell):**
```powershell
pip install -r requirements.txt
```

**Linux/Mac (Bash):**
```bash
pip install -r requirements.txt
```

**한 줄 명령어 (PowerShell):**
```powershell
pip install -r requirements.txt; python scripts/verify_environment.py
```

**한 줄 명령어 (Bash):**
```bash
pip install -r requirements.txt && python scripts/verify_environment.py
```

### 2. 디렉토리 구조 확인

```
carelink-ai-service/
├── app/
│   └── models/
│       ├── lstm_model.py
│       └── isolation_forest.py
├── scripts/
│   ├── train_lstm.py          # LSTM 학습 스크립트 (생성 필요)
│   ├── train_isolation_forest.py  # Isolation Forest 학습 스크립트 (생성 필요)
│   └── prepare_training_data.py   # 학습 데이터 준비 스크립트 (생성 필요)
├── data/
│   ├── train/                 # 훈련 데이터
│   ├── val/                   # 검증 데이터
│   └── test/                  # 테스트 데이터
└── models/                    # 학습된 모델 저장 위치
    ├── location_pattern_lstm.pth
    └── wandering_anomaly_detector.pkl
```

---

## 데이터 준비

### 1. 학습 데이터 형식

학습 데이터는 다음 형식의 JSON 파일 또는 CSV 파일이어야 합니다:

**JSON 형식:**
```json
{
  "patient_id": "patient-001",
  "locations": [
    {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-11-15T10:00:00Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 85
    },
    ...
  ],
  "label": "normal"  // "normal" 또는 "anomaly"
}
```

**CSV 형식:**
```csv
patient_id,latitude,longitude,timestamp,accuracy,speed,heading,batteryLevel,label
patient-001,37.5665,126.9780,2025-11-15T10:00:00Z,10.0,1.2,45.0,85,normal
...
```

### 2. 데이터 수집

#### 방법 1: 학습용 데이터 생성 스크립트 사용 (권장)

**학습용 데이터 생성 스크립트** (`scripts/generate_training_data.py`)를 사용하여 모델 학습에 적합한 데이터를 생성할 수 있습니다.

**Windows (PowerShell):**
```powershell
# 모든 패턴 타입 생성 (정상, 비정상, 배회)
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train

# 정상 패턴만 생성
python scripts/generate_training_data.py --type normal --count 200 --sequence-length 60 --output-dir data/train

# 비정상 패턴만 생성
python scripts/generate_training_data.py --type anomaly --count 100 --sequence-length 60 --output-dir data/train

# 배회 패턴만 생성
python scripts/generate_training_data.py --type wandering --count 50 --sequence-length 60 --output-dir data/train
```

**Linux/Mac (Bash):**
```bash
# 모든 패턴 타입 생성 (정상, 비정상, 배회)
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train

# 정상 패턴만 생성
python scripts/generate_training_data.py --type normal --count 200 --sequence-length 60 --output-dir data/train

# 비정상 패턴만 생성
python scripts/generate_training_data.py --type anomaly --count 100 --sequence-length 60 --output-dir data/train

# 배회 패턴만 생성
python scripts/generate_training_data.py --type wandering --count 50 --sequence-length 60 --output-dir data/train
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train && echo "학습 데이터 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train && echo "학습 데이터 생성 완료"
```

**스크립트 옵션:**

| 옵션 | 기본값 | 설명 |
|------|--------|------|
| `--type` | `all` | 패턴 타입 (normal, anomaly, wandering, all) |
| `--count` | `100` | 각 패턴 타입별 시퀀스 개수 |
| `--sequence-length` | `60` | 각 시퀀스의 길이 (위치 포인트 수) |
| `--base-lat` | `37.5665` | 기준 위도 (서울 시청) |
| `--base-lon` | `126.9780` | 기준 경도 (서울 시청) |
| `--output-dir` | `data/train` | 출력 디렉토리 |
| `--patient-id` | `patient-train` | 환자 ID 접두사 |

**생성되는 패턴:**

- **정상 패턴 (normal)**: 집 주변 반경 500m 이내 순환 이동, 보행 속도 (0.5~2.0 m/s)
- **비정상 패턴 (anomaly)**: 급격한 방향 변화, 비정상적인 속도, 집에서 멀리 떨어진 위치
- **배회 패턴 (wandering)**: 반복적인 이동, 불규칙한 경로, 속도 변화가 큼

#### 방법 2: 실제 데이터베이스에서 추출

실제 운영 데이터가 있는 경우 Supabase에서 데이터를 추출할 수 있습니다.

```python
# scripts/extract_from_database.py (예시)
import pandas as pd
from supabase import create_client
import json
from datetime import datetime, timedelta

# Supabase 연결
supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# 최근 30일 데이터 조회
end_date = datetime.now()
start_date = end_date - timedelta(days=30)

# 위치 로그 조회
response = supabase.table('location_logs')\
    .select('*')\
    .gte('timestamp', start_date.isoformat())\
    .lte('timestamp', end_date.isoformat())\
    .execute()

# 데이터 변환 및 저장
# ...
```

#### 방법 3: 테스트 데이터 생성 스크립트 사용

기존 테스트 데이터 생성 스크립트를 사용할 수도 있습니다.

**Windows (PowerShell):**
```powershell
# 정상 패턴 데이터 생성
python scripts/generate_test_data.py --type normal --count 1000 --output data/train/normal_data.json

# 비정상 패턴 데이터 생성
python scripts/generate_test_data.py --type anomaly --count 500 --output data/train/anomaly_data.json
```

**Linux/Mac (Bash):**
```bash
# 정상 패턴 데이터 생성
python scripts/generate_test_data.py --type normal --count 1000 --output data/train/normal_data.json

# 비정상 패턴 데이터 생성
python scripts/generate_test_data.py --type anomaly --count 500 --output data/train/anomaly_data.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_test_data.py --type normal --count 1000 --output data/train/normal_data.json; python scripts/generate_test_data.py --type anomaly --count 500 --output data/train/anomaly_data.json && echo "테스트 데이터 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_test_data.py --type normal --count 1000 --output data/train/normal_data.json && python scripts/generate_test_data.py --type anomaly --count 500 --output data/train/anomaly_data.json && echo "테스트 데이터 생성 완료"
```

### 3. 데이터 전처리

생성된 학습 데이터를 모델 학습에 적합한 형식으로 변환하고 train/val/test로 분할합니다.

**Windows (PowerShell):**
```powershell
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format both
```

**Linux/Mac (Bash):**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format both
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format both && echo "데이터 전처리 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format both && echo "데이터 전처리 완료"
```

**스크립트 옵션:**

| 옵션 | 기본값 | 설명 |
|------|--------|------|
| `--input` | 필수 | 입력 데이터 디렉토리 (JSON 파일들이 있는 디렉토리) |
| `--output` | 필수 | 출력 디렉토리 |
| `--train-split` | `0.8` | 훈련 데이터 비율 |
| `--val-split` | `0.1` | 검증 데이터 비율 |
| `--test-split` | `0.1` | 테스트 데이터 비율 |
| `--format` | `both` | 출력 형식 (json, csv, both) |
| `--seed` | `42` | 랜덤 시드 (재현성 보장) |

**출력 결과:**

```
data/processed/
├── train.json, train.csv    # 훈련 데이터 (80%)
├── val.json, val.csv        # 검증 데이터 (10%)
└── test.json, test.csv      # 테스트 데이터 (10%)
```

**전체 워크플로우 예시:**

**Windows (PowerShell):**
```powershell
# 1. 학습 데이터 생성
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train

# 2. 데이터 전처리 및 분할
python scripts/prepare_training_data.py --input data/train --output data/processed --format both

# 3. 데이터 검증
python scripts/validate_training_data.py --data-dir data/processed --min-samples 100 --check-missing
```

**Linux/Mac (Bash):**
```bash
# 1. 학습 데이터 생성
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train

# 2. 데이터 전처리 및 분할
python scripts/prepare_training_data.py --input data/train --output data/processed --format both

# 3. 데이터 검증
python scripts/validate_training_data.py --data-dir data/processed --min-samples 100 --check-missing
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train; python scripts/prepare_training_data.py --input data/train --output data/processed --format both; python scripts/validate_training_data.py --data-dir data/processed --min-samples 100 --check-missing && echo "데이터 준비 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train && python scripts/prepare_training_data.py --input data/train --output data/processed --format both && python scripts/validate_training_data.py --data-dir data/processed --min-samples 100 --check-missing && echo "데이터 준비 완료"
```

### 4. 데이터 검증

**Windows (PowerShell):**
```powershell
python scripts/validate_training_data.py --data-dir data/train/ --min-samples 100 --check-missing
```

**Linux/Mac (Bash):**
```bash
python scripts/validate_training_data.py --data-dir data/train/ --min-samples 100 --check-missing
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/validate_training_data.py --data-dir data/train/ --min-samples 100 --check-missing && echo "데이터 검증 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/validate_training_data.py --data-dir data/train/ --min-samples 100 --check-missing && echo "데이터 검증 완료"
```

---

## 모델 학습

### 1. LSTM 모델 학습

#### 기본 학습

**Windows (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 100 --batch-size 32 --learning-rate 0.001 --hidden-dim 128 --num-layers 2
```

**Linux/Mac (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 100 --batch-size 32 --learning-rate 0.001 --hidden-dim 128 --num-layers 2
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 100 --batch-size 32 --learning-rate 0.001 --hidden-dim 128 --num-layers 2 && echo "LSTM 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 100 --batch-size 32 --learning-rate 0.001 --hidden-dim 128 --num-layers 2 && echo "LSTM 학습 완료"
```

#### 고급 옵션

**Windows (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

**Linux/Mac (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu && echo "LSTM 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu && echo "LSTM 학습 완료"
```

#### 학습 파라미터 설명

| 파라미터 | 기본값 | 설명 |
|---------|--------|------|
| `--epochs` | 100 | 학습 에포크 수 |
| `--batch-size` | 32 | 배치 크기 |
| `--learning-rate` | 0.001 | 학습률 |
| `--hidden-dim` | 128 | LSTM hidden dimension |
| `--num-layers` | 2 | LSTM 레이어 수 |
| `--dropout` | 0.2 | Dropout 비율 |
| `--early-stopping-patience` | 10 | 조기 종료 patience |
| `--save-best-only` | False | 최고 성능 모델만 저장 |
| `--use-gpu` | False | GPU 사용 여부 |

### 2. Isolation Forest 모델 학습

**Windows (PowerShell):**
```powershell
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256
```

**Linux/Mac (Bash):**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256 && echo "Isolation Forest 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256 && echo "Isolation Forest 학습 완료"
```

#### 학습 파라미터 설명

| 파라미터 | 기본값 | 설명 |
|---------|--------|------|
| `--contamination` | 0.1 | 이상 데이터 비율 추정 |
| `--n-estimators` | 100 | 트리 개수 |
| `--max-samples` | 256 | 각 트리의 최대 샘플 수 |

---

## 학습 모니터링

### 1. TensorBoard 사용

```bash
# TensorBoard 실행
tensorboard --logdir runs/

# 브라우저에서 http://localhost:6006 접속
```

### 2. 학습 로그 확인

```bash
# 실시간 로그 확인
tail -f logs/training.log

# 학습 메트릭 확인
python scripts/plot_training_metrics.py --log-file logs/training.log
```

### 3. 주요 모니터링 지표

- **Loss**: 학습 손실 (감소해야 함)
- **Validation Loss**: 검증 손실 (과적합 방지)
- **Accuracy**: 정확도 (증가해야 함)
- **Precision/Recall**: 정밀도/재현율
- **F1 Score**: F1 점수

---

## 모델 저장

### 1. 자동 저장

학습 스크립트는 다음 위치에 모델을 자동 저장합니다:

- **LSTM 모델**: `models/location_pattern_lstm.pth`
- **Isolation Forest 모델**: `models/wandering_anomaly_detector.pkl`

### 2. 모델 버전 관리

```bash
# 모델 버전 저장
python scripts/save_model_version.py \
    --model-path models/location_pattern_lstm.pth \
    --version 1.0.1 \
    --metrics-file logs/training_metrics.json
```

### 3. 모델 메타데이터 저장

모델과 함께 다음 정보를 저장합니다:

- 학습 파라미터
- 성능 메트릭
- 학습 날짜
- 데이터셋 정보

---

## 문제 해결

### 1. 메모리 부족

**Windows (PowerShell):**
```powershell
# 배치 크기 줄이기
python scripts/train_lstm.py --data-dir data/processed --output-dir models --batch-size 16

# 시퀀스 길이 줄이기
python scripts/train_lstm.py --data-dir data/processed --output-dir models --sequence-length 30
```

**Linux/Mac (Bash):**
```bash
# 배치 크기 줄이기
python scripts/train_lstm.py --data-dir data/processed --output-dir models --batch-size 16

# 시퀀스 길이 줄이기
python scripts/train_lstm.py --data-dir data/processed --output-dir models --sequence-length 30
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --batch-size 16 && echo "학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --batch-size 16 && echo "학습 완료"
```

### 2. 학습이 너무 느림

**Windows (PowerShell):**
```powershell
# GPU 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-gpu

# 멀티프로세싱 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --num-workers 4
```

**Linux/Mac (Bash):**
```bash
# GPU 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-gpu

# 멀티프로세싱 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --num-workers 4
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-gpu && echo "GPU 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-gpu && echo "GPU 학습 완료"
```

### 3. 과적합 발생

**Windows (PowerShell):**
```powershell
# Dropout 증가
python scripts/train_lstm.py --data-dir data/processed --output-dir models --dropout 0.3

# 조기 종료 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --early-stopping-patience 10

# 데이터 증강
python scripts/train_lstm.py --data-dir data/processed --output-dir models --augment-data
```

**Linux/Mac (Bash):**
```bash
# Dropout 증가
python scripts/train_lstm.py --data-dir data/processed --output-dir models --dropout 0.3

# 조기 종료 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --early-stopping-patience 10

# 데이터 증강
python scripts/train_lstm.py --data-dir data/processed --output-dir models --augment-data
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --dropout 0.3 --early-stopping-patience 10 && echo "과적합 방지 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --dropout 0.3 --early-stopping-patience 10 && echo "과적합 방지 학습 완료"
```

### 4. 학습이 수렴하지 않음

**Windows (PowerShell):**
```powershell
# 학습률 조정
python scripts/train_lstm.py --data-dir data/processed --output-dir models --learning-rate 0.0001

# 학습률 스케줄러 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-scheduler
```

**Linux/Mac (Bash):**
```bash
# 학습률 조정
python scripts/train_lstm.py --data-dir data/processed --output-dir models --learning-rate 0.0001

# 학습률 스케줄러 사용
python scripts/train_lstm.py --data-dir data/processed --output-dir models --use-scheduler
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/train_lstm.py --data-dir data/processed --output-dir models --learning-rate 0.0001 --use-scheduler && echo "학습률 조정 학습 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --learning-rate 0.0001 --use-scheduler && echo "학습률 조정 학습 완료"
```

---

## 다음 단계

모델 학습이 완료되면 다음 단계를 진행하세요:

1. [모델 테스트 가이드](./TESTING_GUIDE.md) - 모델 성능 테스트
2. [모델 개선 가이드](./IMPROVEMENT_GUIDE.md) - 모델 성능 개선
3. [성능 평가 가이드](./EVALUATION_GUIDE.md) - 상세 성능 평가

---

## 참고 자료

- [PyTorch 공식 문서](https://pytorch.org/docs/stable/index.html)
- [scikit-learn Isolation Forest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html)
- [시스템 개요](../SYSTEM_OVERVIEW.md)

