# 모델 학습 및 개선 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 개요

이 디렉토리는 CareLink AI Service의 모델 학습, 테스트, 개선, 평가를 위한 종합 가이드를 포함합니다.

## 📚 문서 목록

### 1. [모델 학습 가이드](./TRAINING_GUIDE.md)

모델을 학습하는 방법을 설명합니다.

**주요 내용:**
- 환경 설정
- 데이터 준비
- LSTM 모델 학습
- Isolation Forest 모델 학습
- 학습 모니터링
- 모델 저장

**대상 독자:** 모델을 처음 학습하는 개발자

---

### 2. [모델 테스트 가이드](./TESTING_GUIDE.md)

학습된 모델을 테스트하고 검증하는 방법을 설명합니다.

**주요 내용:**
- 테스트 데이터 준비
- 단위 테스트
- 통합 테스트
- 성능 테스트
- 테스트 결과 분석

**대상 독자:** 모델 테스트를 수행하는 개발자

---

### 3. [모델 개선 가이드](./IMPROVEMENT_GUIDE.md)

모델 성능을 분석하고 개선하는 방법을 설명합니다.

**주요 내용:**
- 성능 분석
- 하이퍼파라미터 튜닝
- 모델 아키텍처 개선
- 데이터 개선
- 앙상블 방법

**대상 독자:** 모델 성능을 개선하려는 개발자

---

### 4. [모델 성능 평가 가이드](./EVALUATION_GUIDE.md)

모델의 성능을 종합적으로 평가하는 방법을 설명합니다.

**주요 내용:**
- 평가 지표
- 평가 방법
- 결과 분석
- 평가 리포트
- 벤치마크

**대상 독자:** 모델 성능을 평가하는 개발자 및 관리자

---

## 🚀 빠른 시작

> **⚠️ 중요:** 모든 명령어는 **CareLink 가상환경**에서 실행해야 합니다.
> 
> **가상환경 활성화:**
> ```bash
> # Windows (PowerShell)
> cd E:\work\Projects\CareLink\carelink\carelink-ai-service; venv\Scripts\activate
> 
> # Windows (CMD)
> cd E:\work\Projects\CareLink\carelink\carelink-ai-service && venv\Scripts\activate.bat
> 
> # Linux/Mac (Bash)
> cd /path/to/carelink-ai-service && source venv/bin/activate
> ```

### 0. 환경 확인

```bash
python scripts/verify_environment.py
```

**한 줄 명령어:**
```bash
python scripts/verify_environment.py
```

### 1. 학습 데이터 생성

```bash
# 모든 패턴 타입 생성 (정상, 비정상, 배회)
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

**한 줄 명령어:**
```bash
python scripts/generate_training_data.py --type all --count 200 --sequence-length 60 --output-dir data/train
```

```bash
# 데이터 전처리 및 train/val/test 분할
python scripts/prepare_training_data.py --input data/train --output data/processed --format json
```

**한 줄 명령어:**
```bash
python scripts/prepare_training_data.py --input data/train --output data/processed --format json
```

### 2. 모델 학습

```bash
# Isolation Forest 모델 학습
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models
```

**한 줄 명령어:**
```bash
python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models
```

```bash
# LSTM 모델 학습
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16
```

**한 줄 명령어:**
```bash
python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16
```

### 3. 모델 테스트

```bash
# 간단한 통합 테스트
python scripts/simple_test.py
```

**한 줄 명령어:**
```bash
python scripts/simple_test.py
```

```bash
# 모델 정확도 테스트
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

**한 줄 명령어:**
```bash
python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

```bash
# 전체 테스트 실행
python scripts/run_all_tests.py
```

**한 줄 명령어:**
```bash
python scripts/run_all_tests.py
```

### 4. 모델 평가

```bash
# 정확도 리포트 확인
cat results/accuracy_report.json
```

**Windows PowerShell 한 줄 명령어:**
```powershell
Get-Content results/accuracy_report.json
```

---

## 📊 워크플로우

```
1. 학습 데이터 생성 (generate_training_data.py)
   ↓
2. 데이터 전처리 및 분할 (prepare_training_data.py)
   ↓
3. 모델 학습 (TRAINING_GUIDE.md)
   ↓
4. 모델 테스트 (TESTING_GUIDE.md)
   ↓
5. 모델 평가 (EVALUATION_GUIDE.md)
   ↓
6. 성능 분석
   ↓
7. 모델 개선 (IMPROVEMENT_GUIDE.md)
   ↓
8. 재평가 및 배포
```

---

## 🛠️ 필수 도구

### Python 패키지

```bash
pip install torch scikit-learn pandas numpy
pip install matplotlib seaborn tensorboard
pip install optuna  # 하이퍼파라미터 튜닝
pip install pytest pytest-cov  # 테스트
```

### 스크립트

- `scripts/generate_training_data.py`: 학습용 데이터 생성
- `scripts/prepare_training_data.py`: 데이터 전처리 및 분할
- `scripts/train_lstm.py`: LSTM 모델 학습
- `scripts/train_isolation_forest.py`: Isolation Forest 모델 학습
- `scripts/evaluate_model.py`: 모델 평가
- `scripts/hyperparameter_tuning.py`: 하이퍼파라미터 튜닝
- `scripts/test_model_accuracy.py`: 정확도 테스트

---

## 📈 성능 목표

| 지표 | 목표 | 현재 |
|------|------|------|
| 정확도 | ≥ 93% | - |
| 정밀도 | ≥ 90% | - |
| 재현율 | ≥ 95% | - |
| F1 Score | ≥ 0.93 | - |
| False Positive Rate | ≤ 10% | - |
| False Negative Rate | ≤ 5% | - |
| 위치 예측 MAE | ≤ 50m | - |
| 응답 시간 | ≤ 1.5s | - |

---

## 🔗 관련 문서

- [시스템 개요](../SYSTEM_OVERVIEW.md) - 전체 시스템 아키텍처
- [API 명세서](../API_SPECIFICATION.md) - API 엔드포인트
- [실행 가이드](../RUNNING_GUIDE.md) - 서비스 실행 방법
- [테스트 가이드](../TESTING_GUIDE.md) - 일반 테스트 가이드

---

## 📝 참고 사항

1. **데이터 준비**: 모델 학습 전 충분한 양의 고품질 데이터가 필요합니다.
2. **하이퍼파라미터**: 기본값으로 시작하되, 데이터에 맞게 조정이 필요합니다.
3. **검증**: 학습 중 과적합을 방지하기 위해 검증 데이터셋을 사용하세요.
4. **버전 관리**: 학습된 모델은 버전과 함께 저장하고 관리하세요.
5. **문서화**: 학습 파라미터와 결과를 문서화하여 재현 가능하게 하세요.

---

## 🆘 문제 해결

문제가 발생하면 다음을 확인하세요:

1. [모델 학습 가이드 - 문제 해결](./TRAINING_GUIDE.md#문제-해결)
2. [모델 테스트 가이드 - 문제 해결](./TESTING_GUIDE.md#문제-해결)
3. [시스템 개요 - 문제 해결](../SYSTEM_OVERVIEW.md#문제-해결)

---

**문서 버전:** 1.0.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀

