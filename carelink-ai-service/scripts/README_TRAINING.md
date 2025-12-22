# 모델 학습 가이드

## 환경 설정

### 1. 필수 패키지 설치

현재 시스템에 NumPy 2.x가 설치되어 있어 scikit-learn과 호환성 문제가 있습니다. 
다음 명령어로 올바른 버전을 설치하세요:

```bash
# 가상 환경 활성화 (권장)
python -m venv CareLink
CareLink\Scripts\activate  # Windows
# 또는
source CareLink/bin/activate  # Linux/Mac

# requirements.txt에 명시된 버전 설치
pip install -r requirements.txt

# 또는 개별 설치
pip install torch==2.1.0
pip install scikit-learn==1.3.2
pip install numpy==1.24.3
pip install pandas==2.1.3
```

### 2. NumPy 버전 확인

```bash
python -c "import numpy; print(numpy.__version__)"
# 1.24.3이어야 함 (2.x는 scikit-learn과 호환되지 않음)
```

---

## 모델 학습

### 1. Isolation Forest 모델 학습

```bash
cd carelink-ai-service
python scripts/train_isolation_forest.py \
    --data-dir data/processed \
    --output-dir models \
    --contamination 0.1 \
    --n-estimators 100
```

**옵션:**
- `--data-dir`: 학습 데이터 디렉토리 (train.json, val.json 포함)
- `--output-dir`: 모델 저장 디렉토리 (기본값: models)
- `--contamination`: 오염 비율 0.0~0.5 (기본값: 0.1)
- `--n-estimators`: 트리 개수 (기본값: 100)
- `--max-samples`: 최대 샘플 수 (기본값: 256)
- `--random-state`: 랜덤 시드 (기본값: 42)

### 2. LSTM 모델 학습

```bash
cd carelink-ai-service
python scripts/train_lstm.py \
    --data-dir data/processed \
    --output-dir models \
    --epochs 100 \
    --batch-size 32 \
    --learning-rate 0.001
```

**옵션:**
- `--data-dir`: 학습 데이터 디렉토리 (train.json, val.json, test.json 포함)
- `--output-dir`: 모델 저장 디렉토리 (기본값: models)
- `--epochs`: 학습 에폭 수 (기본값: 100)
- `--batch-size`: 배치 크기 (기본값: 32)
- `--learning-rate`: 학습률 (기본값: 0.001)
- `--sequence-length`: 시퀀스 길이 (기본값: 60)
- `--hidden-dim`: LSTM hidden dimension (기본값: 128)
- `--num-layers`: LSTM layer 수 (기본값: 2)
- `--dropout`: Dropout 비율 (기본값: 0.2)
- `--device`: 디바이스 (auto, cpu, cuda) (기본값: auto)

---

## 학습 결과

학습이 완료되면 다음 파일이 생성됩니다:

```
models/
├── location_pattern_lstm.pth          # LSTM 모델
└── wandering_anomaly_detector.pkl     # Isolation Forest 모델
```

---

## 문제 해결

### NumPy 버전 호환성 문제

**증상:**
```
ValueError: numpy.dtype size changed, may indicate binary incompatibility.
```

**해결:**
1. NumPy 1.x 버전 설치 (requirements.txt에 명시된 버전)
2. scikit-learn 재설치

```bash
pip uninstall numpy scikit-learn
pip install numpy==1.24.3
pip install scikit-learn==1.3.2
```

### PyTorch 설치 문제

**Windows:**
```bash
pip install torch==2.1.0 --index-url https://download.pytorch.org/whl/cpu
```

**CUDA 지원 (GPU):**
```bash
pip install torch==2.1.0 --index-url https://download.pytorch.org/whl/cu118
```

### 메모리 부족

배치 크기를 줄이세요:
```bash
python scripts/train_lstm.py --batch-size 16 ...
```

---

## 학습 모니터링

### LSTM 학습 진행 상황

학습 중 다음 정보가 출력됩니다:
- Epoch별 손실 (Train Loss, Val Loss)
- 정확도 (Train Acc, Val Acc)
- 학습률 (LR)

### 최고 모델 자동 저장

검증 손실이 가장 낮은 모델이 자동으로 저장됩니다.

---

## 다음 단계

학습이 완료되면:

1. **모델 테스트**: `pytest tests/ -v`
2. **모델 평가**: `python scripts/evaluate_model.py ...`
3. **모델 개선**: `python scripts/hyperparameter_tuning.py ...`

자세한 내용은 `doc/model/` 디렉토리의 가이드를 참고하세요.

