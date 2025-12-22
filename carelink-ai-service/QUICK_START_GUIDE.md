# CareLink AI Service 빠른 시작 가이드

**가상환경:** CareLink (venv)  
**작성일:** 2025-11-17

---

## 📋 목차

1. [환경 확인](#1-환경-확인)
2. [데이터 준비](#2-데이터-준비)
3. [모델 학습](#3-모델-학습)
4. [모델 테스트](#4-모델-테스트)
5. [모델 평가](#5-모델-평가)

---

## 1. 환경 확인

### 1.1 가상환경 활성화

**Windows (PowerShell):**
```powershell
cd carelink\carelink-ai-service
venv\Scripts\activate
```

**Windows (CMD):**
```cmd
cd carelink\carelink-ai-service
venv\Scripts\activate.bat
```

**Linux/Mac (Bash):**
```bash
cd carelink/carelink-ai-service && source venv/bin/activate
```

**한 줄 명령어 (Bash):**
```bash
cd carelink/carelink-ai-service && source venv/bin/activate && python scripts/verify_environment.py
```

### 1.2 환경 검증

```bash
python scripts/verify_environment.py
```

**예상 출력:**
```
[환경 확인] Python 버전: 3.12.x
[환경 확인] 필수 패키지 확인 중...
[환경 확인] ✓ numpy: 1.26.4
[환경 확인] ✓ scikit-learn: 1.7.2
[환경 확인] ✓ pandas: 2.3.3
[환경 확인] ✓ torch: 2.9.1+cpu (또는 설치 안 됨)
```

---

## 2. 데이터 준비

### 2.1 학습 데이터 생성

**기본 명령어:**
```bash
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train && echo "데이터 생성 완료"
```

**옵션 설명:**
- `--type`: 패턴 타입 (normal, anomaly, wandering, all)
- `--count`: 각 패턴 타입별 시퀀스 개수
- `--sequence-length`: 각 시퀀스의 길이 (기본값: 60)
- `--output-dir`: 출력 디렉토리

**예시:**
```bash
# 정상 패턴 200개, 비정상 패턴 100개, 배회 패턴 50개
python scripts/generate_training_data.py --type normal --count 200 --output-dir data/train
python scripts/generate_training_data.py --type anomaly --count 100 --output-dir data/train
python scripts/generate_training_data.py --type wandering --count 50 --output-dir data/train
```

### 2.2 데이터 전처리 및 분할

**기본 명령어:**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format json
```

**한 줄 명령어 (Bash):**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --train-split 0.8 --val-split 0.1 --test-split 0.1 --format json && echo "전처리 완료"
```

**결과:**
- `data/processed/train.json` - 훈련 데이터 (80%)
- `data/processed/val.json` - 검증 데이터 (10%)
- `data/processed/test.json` - 테스트 데이터 (10%)

### 2.3 데이터 확인

```bash
python scripts/check_training_data.py
```

**한 줄 명령어 (Bash):**
```bash
python scripts/check_training_data.py && echo "데이터 확인 완료"
```

---

## 3. 모델 학습

### 3.1 Isolation Forest 모델 학습

**기본 명령어:**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 && echo "Isolation Forest 학습 완료"
```

**옵션 설명:**
- `--data-dir`: 학습 데이터 디렉토리
- `--output-dir`: 모델 저장 디렉토리
- `--contamination`: 오염 비율 (0.0~0.5, 기본값: 0.1)
- `--n-estimators`: 트리 개수 (기본값: 100)

**예상 시간:** 1-2분

### 3.2 LSTM 모델 학습

**기본 명령어:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16 --learning-rate 0.001
```

**한 줄 명령어 (Bash):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16 --learning-rate 0.001 && echo "LSTM 학습 완료"
```

**고급 옵션:**
```bash
python scripts/train_lstm.py \
    --data-dir data/processed \
    --output-dir models \
    --epochs 200 \
    --batch-size 64 \
    --learning-rate 0.0001 \
    --hidden-dim 256 \
    --num-layers 3 \
    --dropout 0.3 \
    --early-stopping-patience 15 \
    --save-best-only \
    --use-gpu
```

**한 줄 명령어 (Bash, 고급):**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu && echo "LSTM 학습 완료"
```

**예상 시간:** 10-30분 (에폭 수에 따라 다름)

**주의:** PyTorch DLL 문제가 있는 경우 CPU 모드로 실행하거나 다른 환경에서 실행해야 합니다.

---

## 4. 모델 테스트

### 4.1 간단한 통합 테스트

**기본 명령어:**
```bash
python scripts/simple_test.py
```

**한 줄 명령어 (Bash):**
```bash
python scripts/simple_test.py && echo "통합 테스트 완료"
```

**테스트 항목:**
- Isolation Forest 모델 로드 및 예측
- 전처리 서비스
- 테스트 데이터 확인
- 모델 파일 확인

### 4.2 모델 정확도 테스트

**기본 명령어:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**한 줄 명령어 (Bash):**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest && echo "정확도 테스트 완료"
```

**모델 선택:**
- `--model isolation_forest`: Isolation Forest만 테스트
- `--model lstm`: LSTM만 테스트 (PyTorch 필요)
- `--model both`: 둘 다 테스트

### 4.3 전체 테스트 실행

**기본 명령어:**
```bash
python scripts/run_all_tests.py
```

**한 줄 명령어 (Bash):**
```bash
python scripts/run_all_tests.py && echo "전체 테스트 완료"
```

---

## 5. 모델 평가

### 5.1 단위 테스트 (pytest)

**기본 명령어:**
```bash
pytest tests/unit/ -v
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/unit/ -v --tb=short && echo "단위 테스트 완료"
```

**특정 테스트만 실행:**
```bash
pytest tests/unit/test_preprocessing.py -v
pytest tests/unit/test_isolation_forest.py -v
```

### 5.2 통합 테스트

```bash
pytest tests/integration/ -v
```

**한 줄 명령어 (Bash):**
```bash
pytest tests/integration/ -v --tb=short && echo "통합 테스트 완료"
```

---

## 전체 워크플로우 (한 줄 명령어)

### 전체 프로세스 (Bash)

```bash
# 1. 환경 확인
cd carelink/carelink-ai-service && source venv/bin/activate && python scripts/verify_environment.py

# 2. 데이터 생성
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train

# 3. 데이터 전처리
python scripts/prepare_training_data.py --input data/train --output data/processed --format json

# 4. Isolation Forest 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models

# 5. 테스트
python scripts/simple_test.py && python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

### 전체 프로세스 (PowerShell)

```powershell
# 1. 환경 확인
cd carelink\carelink-ai-service; venv\Scripts\activate; python scripts/verify_environment.py

# 2. 데이터 생성
python scripts/generate_training_data.py --type all --count 100 --sequence-length 60 --output-dir data/train

# 3. 데이터 전처리
python scripts/prepare_training_data.py --input data/train --output data/processed --format json

# 4. Isolation Forest 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models

# 5. 테스트
python scripts/simple_test.py; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

---

## 문제 해결

### PyTorch DLL 문제

**증상:**
```
OSError: [WinError 1114] DLL 초기화 루틴을 실행할 수 없습니다
```

**해결 방법:**
1. Visual C++ Redistributable 설치
2. 또는 CPU 전용 PyTorch 재설치:
   ```bash
   pip uninstall torch -y
   pip install torch --index-url https://download.pytorch.org/whl/cpu
   ```

### scikit-learn 버전 경고

**증상:**
```
InconsistentVersionWarning: Trying to unpickle estimator from version 1.3.2 when using version 1.7.2
```

**해결 방법:**
- 경고일 뿐 기능은 정상 작동
- 모델 재학습으로 해결 가능

### 데이터 디렉토리 오류

**증상:**
```
[오류] 학습 데이터를 찾을 수 없습니다
```

**해결 방법:**
- `--data-dir`을 `data/processed`로 지정 (전처리된 데이터 사용)
- 또는 `data/train`에 원본 데이터가 있는지 확인

---

## 체크리스트

### 환경 설정
- [ ] 가상환경 활성화
- [ ] 필수 패키지 설치 확인
- [ ] 환경 검증 통과

### 데이터 준비
- [ ] 학습 데이터 생성 완료
- [ ] 데이터 전처리 완료
- [ ] train/val/test 분할 확인

### 모델 학습
- [ ] Isolation Forest 모델 학습 완료
- [ ] LSTM 모델 학습 완료 (선택)
- [ ] 모델 파일 생성 확인

### 테스트
- [ ] 간단한 통합 테스트 통과
- [ ] 모델 정확도 테스트 완료
- [ ] 전체 테스트 실행 완료

---

## 관련 문서

- [모델 학습 가이드](./doc/model/TRAINING_GUIDE.md)
- [모델 테스트 가이드](./doc/model/TESTING_GUIDE.md)
- [모델 평가 가이드](./doc/model/EVALUATION_GUIDE.md)
- [모델 개선 가이드](./doc/model/IMPROVEMENT_GUIDE.md)

---

## 빠른 참조

### 가장 자주 사용하는 명령어

```bash
# 환경 확인
python scripts/verify_environment.py

# 데이터 생성 및 전처리
python scripts/generate_training_data.py --type all --count 100 --output-dir data/train
python scripts/prepare_training_data.py --input data/train --output data/processed --format json

# 모델 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models

# 테스트
python scripts/simple_test.py
```

