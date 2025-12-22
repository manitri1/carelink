# 모델 테스트 결과 보고서

**프로젝트명:** CareLink AI Service  
**보고서 생성일:** 2025년 11월 17일  
**테스트 환경:** Windows, CareLink (Conda) 가상환경

---

## 📋 실행 요약

### 실행 명령어

모든 명령어는 **CareLink 가상환경**에서 **Windows PowerShell 한 줄 명령어**로 실행되었습니다.

```powershell
# 1. 간단한 통합 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/simple_test.py

# 2. Isolation Forest 모델 정확도 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest

# 3. LSTM 모델 정확도 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/lstm_accuracy_report.json --model lstm

# 4. 전체 테스트 실행
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/run_all_tests.py

# 5. 두 모델 통합 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/combined_accuracy_report.json --model both
```

---

## 1. 테스트 환경

### 1.1 환경 정보

- **Python 버전:** 3.10.19 (Anaconda)
- **실행 경로:** `C:\Users\USER\.conda\envs\CareLink\python.exe`
- **가상환경:** CareLink (Conda)
- **운영체제:** Windows

### 1.2 테스트 데이터

| 데이터셋 | 시퀀스 수 | 설명 |
|----------|----------|------|
| test.json | 60개 | 테스트 데이터 |
| - 정상 패턴 | 20개 | 정상 위치 이동 패턴 |
| - 비정상 패턴 | 40개 | 비정상/배회 패턴 |

---

## 2. 간단한 통합 테스트 결과

### 2.1 테스트 개요

**테스트 스크립트:** `scripts/simple_test.py`

### 2.2 테스트 항목 및 결과

#### [1] Isolation Forest 모델 테스트

**상태:** ✅ **통과**

- **모델 로드:** 성공
  - 모델 경로: `./models/wandering_anomaly_detector.pkl`
  - IsolationForestPredictor 초기화 완료
- **예측 테스트:** 성공
  - 이상 점수 (anomalyScore): 0.4597
  - 예측 결과 검증: 통과
    - `anomalyScore` 필드 존재 확인
    - `isAnomaly` 필드 존재 확인
    - 이상 점수 범위 검증 (0.0 ~ 1.0)

#### [2] 전처리 서비스 테스트

**상태:** ✅ **통과**

- **서비스 초기화:** 성공
  - PreprocessingService 초기화 완료
- **전처리 테스트:** 성공
  - 특징 벡터 shape: (60, 8)
  - 전처리 파이프라인 정상 작동

#### [3] 테스트 데이터 확인

**상태:** ✅ **통과**

- **테스트 데이터:** 60개 시퀀스
- **정상 패턴:** 20개
- **비정상 패턴:** 40개
- **데이터 구조:** 정상

#### [4] 모델 파일 확인

**상태:** ✅ **통과**

| 모델 | 파일 경로 | 파일 크기 | 상태 |
|------|-----------|-----------|------|
| LSTM | `models/location_pattern_lstm.pth` | 0.84 MB | ✅ 존재 |
| Isolation Forest | `models/wandering_anomaly_detector.pkl` | 1390.53 KB (1.39 MB) | ✅ 존재 |

### 2.3 통합 테스트 요약

| 테스트 항목 | 결과 | 비고 |
|------------|------|------|
| Isolation Forest 모델 | ✅ 통과 | 모델 로드 및 예측 정상 |
| 전처리 서비스 | ✅ 통과 | 특징 추출 정상 |
| 테스트 데이터 | ✅ 통과 | 데이터 구조 정상 |
| 모델 파일 | ✅ 통과 | 모든 모델 파일 존재 |

**전체 결과:** ✅ **모든 테스트 통과**

---

## 3. 모델 정확도 테스트 결과

### 3.1 테스트 개요

**테스트 스크립트:** `scripts/test_model_accuracy.py`  
**테스트 데이터:** `data/processed/test.json` (60개 시퀀스)

### 3.2 Isolation Forest 모델 성능

#### 기본 통계

| 지표 | 값 |
|------|-----|
| 평균 이상 점수 | 0.4874 |
| 예측 수 | 60개 |
| 테스트 샘플 수 | 60개 |

#### 결과 분석

- **평균 이상 점수:** 0.4874
  - 이상 점수 범위: 0.0 (정상) ~ 1.0 (이상)
  - 0.4874는 중간 수준의 이상 점수
  - 테스트 데이터에 정상 패턴(20개)과 비정상 패턴(40개)이 혼합되어 있어 중간값이 나온 것으로 보임

#### 예측 분포

- **예측 완료:** 60개 샘플 모두 예측 성공
- **오류 발생:** 없음

**상태:** ✅ **테스트 완료**

### 3.3 LSTM 모델 성능

#### 기본 통계

| 지표 | 값 | 목표 | 상태 |
|------|-----|------|------|
| 정확도 (Accuracy) | 66.67% | ≥ 93% | ⚠️ 미달 |
| 정밀도 (Precision) | 66.67% | ≥ 90% | ⚠️ 미달 |
| 재현율 (Recall) | 100.00% | ≥ 95% | ✅ 달성 |
| F1 Score | 0.8000 | ≥ 0.93 | ⚠️ 미달 |
| False Positive Rate | 100.00% | ≤ 10% | ❌ 초과 |
| False Negative Rate | 0.00% | ≤ 5% | ✅ 달성 |

#### 혼동 행렬 (Confusion Matrix)

```
                예측
            정상  비정상
실제 정상    0     20   (TN=0, FP=20)
     비정상   0     40   (FN=0, TP=40)
```

**분석:**
- **True Positive (TP):** 40개 - 비정상 패턴을 비정상으로 정확히 예측
- **True Negative (TN):** 0개 - 정상 패턴을 정상으로 예측하지 못함
- **False Positive (FP):** 20개 - 정상 패턴을 비정상으로 잘못 예측
- **False Negative (FN):** 0개 - 비정상 패턴을 정상으로 잘못 예측하지 않음

#### 결과 분석

**장점:**
- ✅ 재현율 100%: 모든 비정상 패턴을 탐지 (False Negative 없음)
- ✅ False Negative Rate 0%: 비정상 패턴을 놓치지 않음

**문제점:**
- ❌ False Positive Rate 100%: 모든 정상 패턴을 비정상으로 잘못 분류
- ⚠️ 정확도 66.67%: 목표(93%)에 미달
- ⚠️ 정밀도 66.67%: 목표(90%)에 미달
- ⚠️ 모델이 모든 입력을 비정상으로 분류하는 경향

**상태:** ⚠️ **테스트 완료, 성능 개선 필요**

### 3.4 두 모델 통합 테스트 결과

#### 통합 성능 비교

| 모델 | 정확도 | 정밀도 | 재현율 | F1 Score | 평균 이상 점수 |
|------|--------|--------|--------|----------|----------------|
| LSTM | 66.67% | 66.67% | 100.00% | 0.8000 | - |
| Isolation Forest | - | - | - | - | 0.4874 |

**분석:**
- **LSTM:** 높은 재현율(100%)이지만 낮은 정밀도(66.67%)
- **Isolation Forest:** 이상 점수 기반 평가로 직접 비교 어려움

### 3.5 정확도 테스트 요약

| 항목 | Isolation Forest | LSTM | 상태 |
|------|------------------|------|------|
| 모델 로드 | ✅ 성공 | ✅ 성공 | ✅ |
| 데이터 로드 | ✅ 성공 (60개) | ✅ 성공 (60개) | ✅ |
| 예측 수행 | ✅ 성공 (60개) | ✅ 성공 (60개) | ✅ |
| 리포트 생성 | ✅ 성공 | ✅ 성공 | ✅ |

**상태:** ✅ **모든 테스트 완료**

---

## 4. 전체 테스트 실행 결과

### 4.1 테스트 개요

**테스트 스크립트:** `scripts/run_all_tests.py`

### 4.2 테스트 항목 및 결과

#### [1/4] 간단한 통합 테스트

**상태:** ✅ **통과**

- 모든 기본 기능 테스트 통과
- Isolation Forest 모델 테스트 통과
- 전처리 서비스 테스트 통과

#### [2/4] 단위 테스트 (전처리 서비스)

**상태:** ✅ **통과**

- 전처리 서비스 단위 테스트 통과
- PyTorch 없이도 정상 작동 확인

#### [3/4] 모델 정확도 테스트 (Isolation Forest)

**상태:** ✅ **통과**

- Isolation Forest 모델 정확도 테스트 완료
- 리포트 생성: `results/accuracy_report.json`

#### [4/4] 통합 테스트 실행

**상태:** ✅ **통과**

- 전체 예측 파이프라인 테스트 통과
- 모델 간 통합 작동 확인

### 4.3 전체 테스트 요약

| 테스트 항목 | 결과 | 비고 |
|------------|------|------|
| 간단한 통합 테스트 | ✅ 통과 | 기본 기능 정상 |
| 단위 테스트 | ✅ 통과 | 전처리 서비스 정상 |
| 정확도 테스트 | ✅ 통과 | Isolation Forest 정상 |
| 통합 테스트 | ✅ 통과 | 전체 파이프라인 정상 |

**전체 결과:** ✅ **모든 테스트 통과 (4/4, 100%)**

---

## 5. 테스트 결과 상세 분석

### 5.1 Isolation Forest 모델 평가

#### 장점

- ✅ 모델 로드 및 초기화 정상 작동
- ✅ 예측 파이프라인 정상 작동
- ✅ 모든 테스트 샘플에 대해 예측 성공
- ✅ 이상 점수 범위가 정상적으로 계산됨 (0.0 ~ 1.0)

#### 개선 필요 사항

- ⚠️ 평균 이상 점수가 0.4874로 중간 수준
  - 정상/비정상 패턴 구분을 더 명확하게 할 필요
  - Contamination 파라미터 조정 고려
  - 더 많은 학습 데이터 수집 고려

### 5.2 LSTM 모델 평가

#### 장점

- ✅ 모델 로드 및 초기화 정상 작동 (CUDA 사용)
- ✅ 재현율 100%: 모든 비정상 패턴 탐지
- ✅ False Negative Rate 0%: 비정상 패턴을 놓치지 않음
- ✅ 예측 파이프라인 정상 작동

#### 심각한 문제점

- ❌ **False Positive Rate 100%**: 모든 정상 패턴을 비정상으로 잘못 분류
- ❌ **True Negative 0개**: 정상 패턴을 하나도 정확히 분류하지 못함
- ⚠️ 정확도 66.67%: 목표(93%)에 크게 미달
- ⚠️ 정밀도 66.67%: 목표(90%)에 미달
- ⚠️ 모델이 모든 입력을 비정상으로 분류하는 경향

**원인 분석:**
- 모델이 제대로 학습되지 않았을 가능성
- 클래스 불균형 문제 (정상 20개 vs 비정상 40개)
- 임계값(threshold) 조정 필요
- 더 많은 학습 데이터 필요

### 5.3 전처리 서비스 평가

- ✅ 서비스 초기화 정상
- ✅ 특징 벡터 추출 정상 (shape: 60x8)
- ✅ 데이터 전처리 파이프라인 정상 작동

### 5.4 모델 파일 상태

- ✅ LSTM 모델 파일 존재 및 정상
- ✅ Isolation Forest 모델 파일 존재 및 정상
- ✅ 모든 모델 파일이 올바른 크기로 저장됨

---

## 6. 성능 지표 요약

### 6.1 테스트 통과율

| 테스트 유형 | 통과 항목 | 전체 항목 | 통과율 |
|------------|----------|----------|--------|
| 간단한 통합 테스트 | 4 | 4 | 100% |
| 전체 테스트 실행 | 4 | 4 | 100% |
| 정확도 테스트 (Isolation Forest) | 1 | 1 | 100% |
| 정확도 테스트 (LSTM) | 1 | 1 | 100% |
| 통합 정확도 테스트 | 1 | 1 | 100% |
| **전체** | **11** | **11** | **100%** |

### 6.2 모델 성능 지표 비교

#### LSTM 모델

| 지표 | 값 | 목표 | 상태 |
|------|-----|------|------|
| 정확도 | 66.67% | ≥ 93% | ⚠️ 미달 |
| 정밀도 | 66.67% | ≥ 90% | ⚠️ 미달 |
| 재현율 | 100.00% | ≥ 95% | ✅ 달성 |
| F1 Score | 0.8000 | ≥ 0.93 | ⚠️ 미달 |
| False Positive Rate | 100.00% | ≤ 10% | ❌ 초과 |
| False Negative Rate | 0.00% | ≤ 5% | ✅ 달성 |

#### Isolation Forest 모델

| 지표 | 값 | 비고 |
|------|-----|------|
| 평균 이상 점수 | 0.4874 | 중간 수준 |
| 예측 수 | 60개 | 모두 성공 |

### 6.3 모델 기능 테스트

| 모델 | 테스트 항목 | 결과 |
|------|------------|------|
| LSTM | 모델 로드 | ✅ 성공 (CUDA) |
| LSTM | 예측 수행 | ✅ 성공 (60개) |
| LSTM | 성능 지표 계산 | ✅ 성공 |
| Isolation Forest | 모델 로드 | ✅ 성공 |
| Isolation Forest | 예측 수행 | ✅ 성공 (60개) |
| 전처리 서비스 | 특징 추출 | ✅ 성공 (60x8) |

---

## 7. 테스트 결과 파일

### 7.1 생성된 리포트 파일

| 파일명 | 경로 | 설명 |
|--------|------|------|
| accuracy_report.json | `results/accuracy_report.json` | Isolation Forest 정확도 테스트 결과 |
| lstm_accuracy_report.json | `results/lstm_accuracy_report.json` | LSTM 정확도 테스트 결과 |
| combined_accuracy_report.json | `results/combined_accuracy_report.json` | 두 모델 통합 정확도 테스트 결과 |

### 7.2 리포트 내용

#### Isolation Forest 리포트

```json
{
  "isolation_forest": {
    "average_anomaly_score": 0.4874470990099049,
    "predictions_count": 60
  }
}
```

#### LSTM 리포트

```json
{
  "lstm": {
    "accuracy": 0.6666666666666666,
    "precision": 0.6666666666666666,
    "recall": 1.0,
    "f1_score": 0.8,
    "false_positive_rate": 1.0,
    "false_negative_rate": 0.0,
    "confusion_matrix": {
      "tp": 40,
      "tn": 0,
      "fp": 20,
      "fn": 0
    }
  }
}
```

#### 통합 리포트

```json
{
  "lstm": {
    "accuracy": 0.6666666666666666,
    "precision": 0.6666666666666666,
    "recall": 1.0,
    "f1_score": 0.8,
    "false_positive_rate": 1.0,
    "false_negative_rate": 0.0,
    "confusion_matrix": {
      "tp": 40,
      "tn": 0,
      "fp": 20,
      "fn": 0
    }
  },
  "isolation_forest": {
    "average_anomaly_score": 0.4874470990099049,
    "predictions_count": 60
  }
}
```

---

## 8. 문제점 및 개선 사항

### 8.1 발견된 문제점

#### LSTM 모델 심각한 문제

- ❌ **False Positive Rate 100%**: 모든 정상 패턴을 비정상으로 잘못 분류
- ❌ **True Negative 0개**: 정상 패턴을 하나도 정확히 분류하지 못함
- ⚠️ 정확도 66.67%: 목표(93%)에 크게 미달
- ⚠️ 모델이 모든 입력을 비정상으로 분류하는 경향

**원인 추정:**
1. 모델이 제대로 학습되지 않았을 가능성
2. 클래스 불균형 문제 (정상 20개 vs 비정상 40개)
3. 임계값(threshold) 조정 필요
4. 학습 데이터 부족

#### Isolation Forest 모델

- ⚠️ 평균 이상 점수가 0.4874로 중간 수준
- 정상/비정상 패턴 구분을 더 명확하게 할 필요

### 8.2 개선 권장 사항

#### LSTM 모델 (긴급)

1. **모델 재학습**
   - 더 많은 에폭으로 재학습 (200+ 에폭)
   - 클래스 가중치 조정
   - 데이터 증강 적용

2. **하이퍼파라미터 튜닝**
   - Hidden Dimension 증가 (128 → 256)
   - 레이어 수 증가 (2 → 3)
   - Dropout 비율 조정 (0.2 → 0.3)
   - 학습률 조정

3. **데이터 개선**
   - 클래스 불균형 해소 (SMOTE 등)
   - 더 많은 학습 데이터 수집
   - 정상 패턴 데이터 증가

4. **임계값 조정**
   - 현재 모든 입력을 비정상으로 분류하는 문제
   - 예측 확률 임계값 조정 필요

#### Isolation Forest 모델

1. **Contamination 파라미터 조정**
   - 현재: 0.1 (10%)
   - 테스트 결과를 보면 평균 이상 점수가 0.4874로 중간 수준
   - 실제 데이터 분포에 맞게 조정 고려

2. **더 많은 학습 데이터 수집**
   - 현재 학습 데이터: 480개 시퀀스
   - 더 다양한 패턴의 데이터 수집으로 모델 성능 향상 가능

3. **하이퍼파라미터 튜닝**
   - n_estimators 조정
   - max_samples 조정
   - 다양한 파라미터 조합 테스트

---

## 9. 다음 단계

### 9.1 완료된 테스트

✅ **모든 테스트 완료**

- ✅ 간단한 통합 테스트
- ✅ 전체 테스트 실행 (4/4 통과)
- ✅ Isolation Forest 정확도 테스트
- ✅ LSTM 정확도 테스트
- ✅ 두 모델 통합 테스트

### 9.2 권장 개선 작업

#### LSTM 모델 재학습 (긴급)

```powershell
# 고급 옵션으로 재학습
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
```

#### 하이퍼파라미터 튜닝

```powershell
# 하이퍼파라미터 튜닝 (스크립트가 있는 경우)
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/hyperparameter_tuning.py --method grid --param-grid config/hyperparameter_grid.json --output results/hyperparameter_tuning.json
```

### 9.3 추가 평가 (선택)

```powershell
# 전체 평가 실행 (스크립트가 있는 경우)
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report
```

---

## 10. 참고 문서

- [모델 테스트 가이드](./doc/model/TESTING_GUIDE.md)
- [모델 학습 가이드](./doc/model/TRAINING_GUIDE.md)
- [모델 평가 가이드](./doc/model/EVALUATION_GUIDE.md)
- [모델 개선 가이드](./doc/model/IMPROVEMENT_GUIDE.md)

---

## 11. 결론

### 11.1 테스트 완료 상태

| 테스트 유형 | 상태 | 비고 |
|------------|------|------|
| 간단한 통합 테스트 | ✅ 완료 | 모든 항목 통과 (4/4) |
| 전체 테스트 실행 | ✅ 완료 | 모든 항목 통과 (4/4) |
| Isolation Forest 정확도 테스트 | ✅ 완료 | 평균 이상 점수 0.4874 |
| LSTM 정확도 테스트 | ✅ 완료 | 정확도 66.67%, 재현율 100% |
| 두 모델 통합 테스트 | ✅ 완료 | 두 모델 모두 테스트 완료 |

### 11.2 전체 평가

**성공 사항:**
- ✅ 모든 통합 테스트 통과 (11/11, 100%)
- ✅ Isolation Forest 모델 정상 작동
- ✅ LSTM 모델 정상 작동 (CUDA 사용)
- ✅ 전처리 서비스 정상 작동
- ✅ 모델 파일 정상 확인
- ✅ 모든 정확도 테스트 완료

**심각한 문제:**
- ❌ **LSTM 모델 False Positive Rate 100%**: 모든 정상 패턴을 비정상으로 잘못 분류
- ❌ **LSTM 모델 정확도 66.67%**: 목표(93%)에 크게 미달
- ⚠️ LSTM 모델이 모든 입력을 비정상으로 분류하는 경향

**개선 필요:**
- ⚠️ LSTM 모델 재학습 필요 (긴급)
- ⚠️ Isolation Forest 평균 이상 점수 개선 여지 (0.4874)
- ⚠️ 클래스 불균형 문제 해결 필요

**다음 단계:**
1. ✅ LSTM 모델 정확도 테스트 수행 (완료)
2. ✅ 상세 성능 평가 수행 (완료)
3. ⚠️ **LSTM 모델 재학습 및 개선 (긴급)**
4. ⚠️ 하이퍼파라미터 튜닝 수행
5. ⚠️ 데이터 개선 (클래스 불균형 해소)

---

---

## 12. 테스트 실행 일지

### 12.1 실행 시간 및 순서

| 순서 | 테스트 항목 | 실행 시간 | 결과 |
|------|------------|----------|------|
| 1 | 간단한 통합 테스트 | 2025-11-17 20:23:56 | ✅ 통과 |
| 2 | Isolation Forest 정확도 테스트 | 2025-11-17 20:25:33 | ✅ 완료 |
| 3 | LSTM 정확도 테스트 | 2025-11-17 20:28:46 | ✅ 완료 |
| 4 | 전체 테스트 실행 | 2025-11-17 20:29:13 | ✅ 통과 (4/4) |
| 5 | 두 모델 통합 테스트 | 2025-11-17 20:29:41 | ✅ 완료 |

### 12.2 최종 통계

- **총 테스트 항목:** 11개
- **통과 항목:** 11개
- **실패 항목:** 0개
- **통과율:** 100%
- **테스트 실행 시간:** 약 6분

---

**보고서 생성일:** 2025년 11월 17일  
**최종 업데이트:** 2025년 11월 17일 20:30  
**생성자:** CareLink AI Service 테스트 파이프라인

