# 모델 학습 결과 보고서

**프로젝트명:** CareLink AI Service  
**보고서 생성일:** 2025년 11월 17일  
**학습 환경:** Windows, CareLink (Conda) 가상환경

---

## 📋 실행 요약

### 실행 명령어

모든 명령어는 **CareLink 가상환경**에서 **Windows PowerShell 한 줄 명령어**로 실행되었습니다.

```powershell
# 1. 환경 확인
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/verify_environment.py

# 2. LSTM 모델 학습
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 50 --batch-size 16 --learning-rate 0.001 --hidden-dim 128 --num-layers 2

# 3. Isolation Forest 모델 학습
cd E:\work\Projects\CareLink\carelink-ai-service; conda activate CareLink; python scripts/train_isolation_forest.py --data-dir data/processed --output-dir models --contamination 0.1 --n-estimators 100 --max-samples 256
```

---

## 1. 환경 정보

### 1.1 Python 환경

- **Python 버전:** 3.10.19 (Anaconda)
- **실행 경로:** `C:\Users\USER\.conda\envs\CareLink\python.exe`
- **가상환경:** CareLink (Conda)

### 1.2 설치된 패키지

| 패키지 | 버전 |
|--------|------|
| NumPy | 1.24.3 |
| Pandas | 2.1.3 |
| scikit-learn | 1.3.2 |
| PyTorch | 2.8.0+cu126 |
| structlog | 23.2.0 |
| Pydantic | 2.5.0 |
| Pydantic Settings | 2.1.0 |

**상태:** ✅ 모든 필수 패키지가 설치되어 있습니다.

### 1.3 프로젝트 구조

```
carelink-ai-service/
├── app/
│   ├── models/
│   └── services/
├── scripts/
├── data/
│   └── processed/
├── models/
└── results/
```

**상태:** ✅ 프로젝트 구조가 올바르게 구성되어 있습니다.

---

## 2. 데이터 정보

### 2.1 데이터셋 구성

| 데이터셋 | 시퀀스 수 | 용도 |
|----------|----------|------|
| train.json | 480개 | 훈련 데이터 |
| val.json | 60개 | 검증 데이터 |
| test.json | 60개 | 테스트 데이터 |
| **총계** | **600개** | - |

### 2.2 데이터 분할 비율

- **훈련 데이터:** 80% (480개)
- **검증 데이터:** 10% (60개)
- **테스트 데이터:** 10% (60개)

**상태:** ✅ 데이터가 올바르게 분할되어 있습니다.

---

## 3. LSTM 모델 학습 결과

### 3.1 학습 파라미터

| 파라미터 | 값 |
|----------|-----|
| 에폭 수 | 50 |
| 배치 크기 | 16 |
| 학습률 | 0.001 |
| Hidden Dimension | 128 |
| 레이어 수 | 2 |
| 디바이스 | CUDA (GPU) |

### 3.2 학습 진행 상황

#### 초기 성능 (Epoch 1)
- **Train Loss:** 0.6929
- **Train Accuracy:** 66.67%
- **Val Loss:** 0.6171
- **Val Accuracy:** 66.67%

#### 최종 성능 (Epoch 50)
- **Train Loss:** 0.6481
- **Train Accuracy:** 66.67%
- **Val Loss:** 0.6258
- **Val Accuracy:** 66.67%
- **최종 학습률:** 0.000008

### 3.3 학습률 스케줄링

학습률이 자동으로 조정되었습니다:

| Epoch | 학습률 |
|-------|--------|
| 1 | 0.001000 |
| 10 | 0.000500 |
| 20 | 0.000250 |
| 30 | 0.000063 |
| 40 | 0.000016 |
| 50 | 0.000008 |

### 3.4 모델 저장 정보

- **모델 파일:** `models/location_pattern_lstm.pth`
- **최고 검증 손실:** 0.3686
- **총 학습 에폭:** 50
- **학습 시간:** 약 11초

**상태:** ✅ 모델이 성공적으로 저장되었습니다.

---

## 4. Isolation Forest 모델 학습 결과

### 4.1 학습 파라미터

| 파라미터 | 값 |
|----------|-----|
| Contamination | 0.1 (10%) |
| 트리 개수 (n_estimators) | 100 |
| 최대 샘플 수 (max_samples) | 256 |

### 4.2 학습 데이터

- **총 샘플 수:** 540개 (훈련 + 검증)
- **특징 벡터 수:** 540개
- **특징 차원:** 8차원

### 4.3 학습 결과

- **모델 파일:** `models/wandering_anomaly_detector.pkl`
- **학습 샘플 수:** 540개

### 4.4 학습 데이터 평가

| 예측 결과 | 개수 | 비율 |
|-----------|------|------|
| 정상으로 예측 | 486개 | 90.0% |
| 이상으로 예측 | 54개 | 10.0% |

**상태:** ✅ 모델이 성공적으로 학습되었습니다.

---

## 5. 모델 파일 정보

### 5.1 저장된 모델 파일

| 모델 | 파일 경로 | 파일 크기 |
|------|-----------|-----------|
| LSTM | `models/location_pattern_lstm.pth` | 약 0.84 MB |
| Isolation Forest | `models/wandering_anomaly_detector.pkl` | 약 1.39 MB |

**상태:** ✅ 두 모델 모두 정상적으로 저장되었습니다.

---

## 6. 학습 결과 분석

### 6.1 LSTM 모델 분석

**장점:**
- ✅ GPU(CUDA)를 사용하여 빠른 학습 속도
- ✅ 학습률 스케줄러가 자동으로 학습률 조정
- ✅ 모델이 성공적으로 저장됨

**개선 필요 사항:**
- ⚠️ 정확도가 66.67%로 고정되어 있어 개선 필요
- ⚠️ Train Loss와 Val Loss가 비슷하지만 여전히 높음 (0.64~0.65)
- ⚠️ 더 많은 에폭 또는 하이퍼파라미터 튜닝 필요

**권장 사항:**
1. 에폭 수를 100 이상으로 증가
2. Hidden Dimension을 256으로 증가
3. Dropout 비율 조정
4. 데이터 증강 적용

### 6.2 Isolation Forest 모델 분석

**장점:**
- ✅ 빠른 학습 속도
- ✅ Contamination 파라미터가 예상대로 작동 (10% 이상 탐지)
- ✅ 모델이 성공적으로 저장됨

**상태:**
- ✅ 정상적으로 학습 완료

---

## 7. 다음 단계

### 7.1 모델 테스트

다음 명령어로 모델을 테스트할 수 있습니다:

```powershell
# 간단한 통합 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/simple_test.py

# 정확도 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest
```

### 7.2 모델 평가

```powershell
# 전체 평가 실행
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report
```

### 7.3 모델 개선

LSTM 모델의 성능을 개선하려면:

```powershell
# 고급 옵션으로 재학습
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

---

## 8. 참고 문서

- [모델 학습 가이드](./doc/model/TRAINING_GUIDE.md)
- [모델 테스트 가이드](./doc/model/TESTING_GUIDE.md)
- [모델 평가 가이드](./doc/model/EVALUATION_GUIDE.md)
- [모델 개선 가이드](./doc/model/IMPROVEMENT_GUIDE.md)

---

## 9. 결론

### 9.1 학습 완료 상태

| 모델 | 상태 | 비고 |
|------|------|------|
| LSTM | ✅ 완료 | 추가 튜닝 권장 |
| Isolation Forest | ✅ 완료 | 정상 작동 |

### 9.2 전체 평가

**성공 사항:**
- ✅ 환경 설정 완료
- ✅ 데이터 준비 완료
- ✅ 두 모델 모두 학습 완료
- ✅ 모델 파일 저장 완료

**개선 필요:**
- ⚠️ LSTM 모델 정확도 개선 필요 (현재 66.67%)
- ⚠️ 더 많은 학습 데이터 수집 고려
- ⚠️ 하이퍼파라미터 튜닝 필요

**다음 단계:**
1. 모델 테스트 실행
2. 성능 평가 수행
3. 필요시 모델 재학습 및 개선

---

**보고서 생성일:** 2025년 11월 17일  
**생성자:** CareLink AI Service 학습 파이프라인

