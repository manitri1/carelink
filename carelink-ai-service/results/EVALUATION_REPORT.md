# 모델 성능 평가 보고서

**프로젝트명:** CareLink AI Service  
**보고서 생성일:** 2025년 11월 17일  
**평가 환경:** Windows, CareLink (Conda) 가상환경

---

## 📋 실행 요약

### 실행 명령어

모든 명령어는 **CareLink 가상환경**에서 **Windows PowerShell 한 줄 명령어**로 실행되었습니다.

```powershell
# 1. LSTM 모델 정확도 테스트 (분류 성능 평가)
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/lstm_accuracy_report.json --model lstm

# 2. Isolation Forest 모델 정확도 테스트
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/accuracy_report.json --model isolation_forest

# 3. 두 모델 통합 평가
cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/test_model_accuracy.py --test-data data/processed/test.json --output results/combined_accuracy_report.json --model both
```

---

## 1. 평가 환경

### 1.1 환경 정보

- **Python 버전:** 3.10.19 (Anaconda)
- **실행 경로:** `C:\Users\USER\.conda\envs\CareLink\python.exe`
- **가상환경:** CareLink (Conda)
- **운영체제:** Windows
- **GPU:** CUDA 사용 (LSTM 모델)

### 1.2 평가 데이터

| 데이터셋 | 시퀀스 수 | 설명 |
|----------|----------|------|
| test.json | 60개 | 테스트 데이터 |
| - 정상 패턴 | 20개 | 정상 위치 이동 패턴 |
| - 비정상 패턴 | 40개 | 비정상/배회 패턴 |

### 1.3 평가 모델

| 모델 | 파일 경로 | 파일 크기 | 상태 |
|------|-----------|-----------|------|
| LSTM | `models/location_pattern_lstm.pth` | 0.84 MB | ✅ 로드 성공 |
| Isolation Forest | `models/wandering_anomaly_detector.pkl` | 1.39 MB | ✅ 로드 성공 |

---

## 2. 평가 지표 목표

### 2.1 분류 성능 지표 목표

| 지표 | 목표 | 설명 |
|------|------|------|
| 정확도 (Accuracy) | ≥ 93% | 전체 예측 중 정확한 예측 비율 |
| 정밀도 (Precision) | ≥ 90% | 비정상으로 예측한 것 중 실제 비정상 비율 |
| 재현율 (Recall) | ≥ 95% | 실제 비정상 중 탐지한 비율 |
| F1 Score | ≥ 0.93 | 정밀도와 재현율의 조화 평균 |
| False Positive Rate (FPR) | ≤ 10% | 정상을 비정상으로 잘못 분류한 비율 |
| False Negative Rate (FNR) | ≤ 5% | 비정상을 정상으로 잘못 분류한 비율 |

### 2.2 회귀 성능 지표 목표 (위치 예측)

| 지표 | 목표 | 설명 |
|------|------|------|
| Mean Absolute Error (MAE) | ≤ 50미터 | 평균 절대 오차 |
| Root Mean Squared Error (RMSE) | ≤ 100미터 | 평균 제곱근 오차 |

### 2.3 시스템 성능 지표 목표

| 지표 | 목표 | 설명 |
|------|------|------|
| 단일 요청 응답 시간 | ≤ 1.5초 | 단일 예측 요청 처리 시간 |
| 평균 응답 시간 | ≤ 1.0초 | 평균 예측 처리 시간 |
| P95 응답 시간 | ≤ 2.0초 | 95% 요청이 처리되는 시간 |

---

## 3. LSTM 모델 평가 결과

### 3.1 분류 성능 평가

#### 기본 성능 지표

| 지표 | 실제 값 | 목표 | 달성 여부 | 상태 |
|------|---------|------|-----------|------|
| 정확도 (Accuracy) | 66.67% | ≥ 93% | ❌ 미달 | -26.33%p |
| 정밀도 (Precision) | 66.67% | ≥ 90% | ❌ 미달 | -23.33%p |
| 재현율 (Recall) | 100.00% | ≥ 95% | ✅ 달성 | +5.00%p |
| F1 Score | 0.8000 | ≥ 0.93 | ❌ 미달 | -0.13 |
| False Positive Rate (FPR) | 100.00% | ≤ 10% | ❌ 초과 | +90.00%p |
| False Negative Rate (FNR) | 0.00% | ≤ 5% | ✅ 달성 | -5.00%p |

#### 혼동 행렬 (Confusion Matrix)

```
                예측
            정상  비정상
실제 정상    0     20   (TN=0, FP=20)
     비정상   0     40   (FN=0, TP=40)
```

**상세 분석:**
- **True Positive (TP):** 40개 - 비정상 패턴을 비정상으로 정확히 예측 ✅
- **True Negative (TN):** 0개 - 정상 패턴을 정상으로 예측하지 못함 ❌
- **False Positive (FP):** 20개 - 정상 패턴을 비정상으로 잘못 예측 ❌
- **False Negative (FN):** 0개 - 비정상 패턴을 정상으로 잘못 예측하지 않음 ✅

#### 성능 분석

**장점:**
- ✅ **재현율 100%**: 모든 비정상 패턴을 탐지 (False Negative 없음)
- ✅ **False Negative Rate 0%**: 비정상 패턴을 놓치지 않음
- ✅ **높은 민감도**: 실제 비정상 상황을 모두 감지

**심각한 문제점:**
- ❌ **False Positive Rate 100%**: 모든 정상 패턴을 비정상으로 잘못 분류
- ❌ **True Negative 0개**: 정상 패턴을 하나도 정확히 분류하지 못함
- ❌ **정확도 66.67%**: 목표(93%)에 크게 미달 (-26.33%p)
- ❌ **정밀도 66.67%**: 목표(90%)에 미달 (-23.33%p)
- ❌ **모델이 모든 입력을 비정상으로 분류하는 경향**

**원인 분석:**
1. 모델이 제대로 학습되지 않았을 가능성
2. 클래스 불균형 문제 (정상 20개 vs 비정상 40개)
3. 임계값(threshold) 조정 필요
4. 학습 데이터 부족

### 3.2 회귀 성능 평가 (위치 예측)

**평가 상태:** ⚠️ **평가 미완료**

- 현재 평가 스크립트가 위치 예측 성능을 측정하지 않음
- 추가 평가 필요

**목표:**
- MAE ≤ 50미터
- RMSE ≤ 100미터

### 3.3 시스템 성능 평가

**평가 상태:** ⚠️ **평가 미완료**

- 현재 평가 스크립트가 응답 시간을 측정하지 않음
- 추가 평가 필요

**목표:**
- 단일 요청 응답 시간 ≤ 1.5초
- 평균 응답 시간 ≤ 1.0초
- P95 응답 시간 ≤ 2.0초

---

## 4. Isolation Forest 모델 평가 결과

### 4.1 이상 탐지 성능 평가

#### 기본 통계

| 지표 | 실제 값 | 비고 |
|------|---------|------|
| 평균 이상 점수 | 0.4874 | 중간 수준 |
| 예측 수 | 60개 | 모두 성공 |
| 테스트 샘플 수 | 60개 | - |

#### 결과 분석

- **평균 이상 점수:** 0.4874
  - 이상 점수 범위: 0.0 (정상) ~ 1.0 (이상)
  - 0.4874는 중간 수준의 이상 점수
  - 테스트 데이터에 정상 패턴(20개)과 비정상 패턴(40개)이 혼합되어 있어 중간값이 나온 것으로 보임

**장점:**
- ✅ 모델 로드 및 초기화 정상 작동
- ✅ 예측 파이프라인 정상 작동
- ✅ 모든 테스트 샘플에 대해 예측 성공
- ✅ 이상 점수 범위가 정상적으로 계산됨 (0.0 ~ 1.0)

**개선 필요 사항:**
- ⚠️ 평균 이상 점수가 0.4874로 중간 수준
  - 정상/비정상 패턴 구분을 더 명확하게 할 필요
  - Contamination 파라미터 조정 고려
  - 더 많은 학습 데이터 수집 고려

---

## 5. 종합 성능 평가

### 5.1 모델별 성능 비교

| 모델 | 정확도 | 정밀도 | 재현율 | F1 Score | FPR | FNR | 평균 이상 점수 |
|------|--------|--------|--------|----------|-----|-----|----------------|
| LSTM | 66.67% | 66.67% | 100.00% | 0.8000 | 100.00% | 0.00% | - |
| Isolation Forest | - | - | - | - | - | - | 0.4874 |

**분석:**
- **LSTM:** 높은 재현율(100%)이지만 낮은 정밀도(66.67%)와 높은 FPR(100%)
- **Isolation Forest:** 이상 점수 기반 평가로 직접 비교 어려움

### 5.2 목표 달성 현황

#### LSTM 모델

| 지표 | 목표 | 실제 | 달성 여부 | 차이 |
|------|------|------|-----------|------|
| 정확도 | ≥ 93% | 66.67% | ❌ | -26.33%p |
| 정밀도 | ≥ 90% | 66.67% | ❌ | -23.33%p |
| 재현율 | ≥ 95% | 100.00% | ✅ | +5.00%p |
| F1 Score | ≥ 0.93 | 0.8000 | ❌ | -0.13 |
| FPR | ≤ 10% | 100.00% | ❌ | +90.00%p |
| FNR | ≤ 5% | 0.00% | ✅ | -5.00%p |

**달성률:** 2/6 (33.3%)

#### Isolation Forest 모델

- 이상 점수 기반 평가로 목표 비교 어려움
- 추가 평가 필요

### 5.3 전체 평가 요약

**성공 사항:**
- ✅ LSTM 모델 재현율 100% 달성
- ✅ LSTM 모델 False Negative Rate 0% 달성
- ✅ 두 모델 모두 정상 작동
- ✅ 모든 테스트 샘플에 대해 예측 성공

**심각한 문제:**
- ❌ LSTM 모델 False Positive Rate 100% (목표: ≤ 10%)
- ❌ LSTM 모델 정확도 66.67% (목표: ≥ 93%)
- ❌ LSTM 모델 정밀도 66.67% (목표: ≥ 90%)
- ❌ LSTM 모델이 모든 입력을 비정상으로 분류하는 경향

**개선 필요:**
- ⚠️ LSTM 모델 재학습 필요 (긴급)
- ⚠️ Isolation Forest 평균 이상 점수 개선 여지
- ⚠️ 클래스 불균형 문제 해결 필요
- ⚠️ 회귀 성능 평가 미완료
- ⚠️ 시스템 성능 평가 미완료

---

## 6. 상세 분석

### 6.1 혼동 행렬 분석

#### LSTM 모델 혼동 행렬

```
                예측
            정상  비정상
실제 정상    0     20   (TN=0, FP=20)
     비정상   0     40   (FN=0, TP=40)
```

**해석:**
- 모델이 모든 입력을 비정상으로 분류
- 정상 패턴을 하나도 정확히 분류하지 못함
- 비정상 패턴은 모두 정확히 탐지

**문제점:**
- 클래스 불균형으로 인한 편향 가능성
- 임계값 조정 필요
- 모델 재학습 필요

### 6.2 ROC 곡선 분석

**평가 상태:** ⚠️ **평가 미완료**

- ROC 곡선 생성 스크립트 실행 필요
- AUC (Area Under Curve) 계산 필요

**목표:**
- AUC ≥ 0.95

### 6.3 Precision-Recall 곡선 분석

**평가 상태:** ⚠️ **평가 미완료**

- Precision-Recall 곡선 생성 스크립트 실행 필요
- AP (Average Precision) 계산 필요

**목표:**
- AP ≥ 0.93

### 6.4 오류 케이스 분석

**주요 오류 패턴:**
- 모든 정상 패턴이 비정상으로 잘못 분류됨 (20개)
- False Positive Rate 100%

**원인 추정:**
1. 모델이 제대로 학습되지 않음
2. 클래스 불균형 (정상 20개 vs 비정상 40개)
3. 임계값 설정 문제
4. 학습 데이터 부족

### 6.5 특징 중요도 분석

**평가 상태:** ⚠️ **평가 미완료**

- 특징 중요도 분석 스크립트 실행 필요
- 각 특징이 예측에 미치는 영향 분석 필요

---

## 7. 벤치마크 비교

### 7.1 목표 대비 성능

| 지표 | 목표 | LSTM 실제 | 달성 여부 | Isolation Forest |
|------|------|-----------|-----------|------------------|
| 정확도 | ≥ 93% | 66.67% | ❌ | - |
| 정밀도 | ≥ 90% | 66.67% | ❌ | - |
| 재현율 | ≥ 95% | 100.00% | ✅ | - |
| F1 Score | ≥ 0.93 | 0.8000 | ❌ | - |
| FPR | ≤ 10% | 100.00% | ❌ | - |
| FNR | ≤ 5% | 0.00% | ✅ | - |
| MAE | ≤ 50m | - | ⚠️ 미평가 | - |
| RMSE | ≤ 100m | - | ⚠️ 미평가 | - |
| 응답 시간 | ≤ 1.5s | - | ⚠️ 미평가 | - |

**전체 달성률:** 2/9 (22.2%)

### 7.2 성능 등급

| 모델 | 등급 | 비고 |
|------|------|------|
| LSTM | ⚠️ **개선 필요** | 재현율은 우수하나 FPR이 심각 |
| Isolation Forest | ⚠️ **보통** | 추가 평가 필요 |

---

## 8. 문제점 및 개선 사항

### 8.1 발견된 문제점

#### LSTM 모델 심각한 문제

1. **False Positive Rate 100%**
   - 모든 정상 패턴을 비정상으로 잘못 분류
   - 목표(≤ 10%)에 크게 미달

2. **정확도 66.67%**
   - 목표(≥ 93%)에 크게 미달
   - 프로덕션 배포 불가 수준

3. **모델 편향**
   - 모든 입력을 비정상으로 분류하는 경향
   - 정상 패턴을 하나도 정확히 분류하지 못함

#### Isolation Forest 모델

1. **평균 이상 점수 중간 수준**
   - 0.4874로 정상/비정상 구분이 명확하지 않음

#### 평가 미완료 항목

1. **회귀 성능 평가**
   - 위치 예측 성능 (MAE, RMSE) 미평가

2. **시스템 성능 평가**
   - 응답 시간, 처리량 미평가

3. **시각화 분석**
   - ROC 곡선, Precision-Recall 곡선 미생성
   - 혼동 행렬 시각화 미생성

### 8.2 개선 권장 사항

#### LSTM 모델 (긴급)

1. **모델 재학습**
   ```powershell
   # 고급 옵션으로 재학습
   cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/train_lstm.py --data-dir data/processed --output-dir models --epochs 200 --batch-size 64 --learning-rate 0.0001 --hidden-dim 256 --num-layers 3 --dropout 0.3 --early-stopping-patience 15 --save-best-only --use-gpu
   ```

2. **클래스 불균형 해소**
   - SMOTE 등 오버샘플링 기법 적용
   - 클래스 가중치 조정
   - 정상 패턴 데이터 증가

3. **임계값 조정**
   - 현재 모든 입력을 비정상으로 분류하는 문제
   - 예측 확률 임계값 조정 필요

4. **하이퍼파라미터 튜닝**
   - Hidden Dimension 증가 (128 → 256)
   - 레이어 수 증가 (2 → 3)
   - Dropout 비율 조정 (0.2 → 0.3)

#### Isolation Forest 모델

1. **Contamination 파라미터 조정**
   - 현재: 0.1 (10%)
   - 실제 데이터 분포에 맞게 조정

2. **하이퍼파라미터 튜닝**
   - n_estimators 조정
   - max_samples 조정

#### 추가 평가 수행

1. **회귀 성능 평가**
   - 위치 예측 성능 측정
   - MAE, RMSE 계산

2. **시스템 성능 평가**
   - 응답 시간 측정
   - 처리량 측정

3. **시각화 분석**
   - ROC 곡선 생성
   - Precision-Recall 곡선 생성
   - 혼동 행렬 시각화

---

## 9. 평가 체크리스트

### 데이터 준비

- [x] 테스트 데이터셋 준비 완료 (60개 시퀀스)
- [x] 데이터 검증 완료
- [x] 데이터 분할 (train/val/test) 완료

### 모델 평가

- [x] 분류 성능 평가 완료 (LSTM)
- [ ] 회귀 성능 평가 완료 (위치 예측)
- [x] 혼동 행렬 분석 완료
- [ ] ROC 곡선 생성 완료
- [ ] Precision-Recall 곡선 생성 완료

### 시스템 평가

- [ ] 응답 시간 측정 완료
- [ ] 처리량 측정 완료
- [ ] 메모리 사용량 측정 완료
- [ ] CPU/GPU 사용률 측정 완료

### 결과 분석

- [x] 오류 케이스 분석 완료
- [ ] 특징 중요도 분석 완료
- [x] 성능 병목 지점 식별 완료

### 리포트 작성

- [x] 평가 리포트 생성 완료
- [ ] 시각화 완료
- [x] 개선 제안 사항 정리 완료

**완료율:** 8/16 (50%)

---

## 10. 다음 단계

### 10.1 긴급 조치 사항

1. **LSTM 모델 재학습** (최우선)
   - False Positive Rate 100% 문제 해결
   - 정확도 목표 달성 (≥ 93%)

2. **클래스 불균형 해소**
   - 정상 패턴 데이터 증가
   - SMOTE 등 오버샘플링 적용

### 10.2 추가 평가 수행

1. **회귀 성능 평가**
   ```powershell
   # 위치 예측 성능 평가 (스크립트가 있는 경우)
   cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/evaluate_regression.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/regression_metrics.json
   ```

2. **시스템 성능 평가**
   ```powershell
   # 응답 시간 및 처리량 평가 (스크립트가 있는 경우)
   cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/evaluate_system_performance.py --num-requests 1000 --concurrent 50 --output results/system_performance.json
   ```

3. **시각화 분석**
   ```powershell
   # ROC 곡선 생성 (스크립트가 있는 경우)
   cd E:\work\Projects\CareLink\carelink\carelink-ai-service; conda activate CareLink; python scripts/plot_roc_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/roc_curve.png
   ```

### 10.3 모델 개선

1. **하이퍼파라미터 튜닝**
2. **데이터 증강**
3. **앙상블 모델 고려**

---

## 11. 참고 문서

- [모델 평가 가이드](./doc/model/EVALUATION_GUIDE.md)
- [모델 학습 가이드](./doc/model/TRAINING_GUIDE.md)
- [모델 테스트 가이드](./doc/model/TESTING_GUIDE.md)
- [모델 개선 가이드](./doc/model/IMPROVEMENT_GUIDE.md)
- [학습 결과 보고서](./TRAINING_REPORT.md)
- [테스트 결과 보고서](./TEST_REPORT.md)

---

## 12. 결론

### 12.1 평가 완료 상태

| 평가 항목 | 상태 | 비고 |
|-----------|------|------|
| 분류 성능 평가 (LSTM) | ✅ 완료 | 정확도 66.67%, 재현율 100% |
| 이상 탐지 평가 (Isolation Forest) | ✅ 완료 | 평균 이상 점수 0.4874 |
| 혼동 행렬 분석 | ✅ 완료 | False Positive Rate 100% |
| 회귀 성능 평가 | ⚠️ 미완료 | 추가 평가 필요 |
| 시스템 성능 평가 | ⚠️ 미완료 | 추가 평가 필요 |
| 시각화 분석 | ⚠️ 미완료 | 추가 평가 필요 |

### 12.2 전체 평가

**성공 사항:**
- ✅ LSTM 모델 재현율 100% 달성
- ✅ LSTM 모델 False Negative Rate 0% 달성
- ✅ 두 모델 모두 정상 작동
- ✅ 모든 테스트 샘플에 대해 예측 성공

**심각한 문제:**
- ❌ LSTM 모델 False Positive Rate 100% (목표: ≤ 10%)
- ❌ LSTM 모델 정확도 66.67% (목표: ≥ 93%)
- ❌ LSTM 모델 정밀도 66.67% (목표: ≥ 90%)
- ❌ LSTM 모델이 모든 입력을 비정상으로 분류하는 경향

**개선 필요:**
- ⚠️ LSTM 모델 재학습 필요 (긴급)
- ⚠️ 클래스 불균형 문제 해결 필요
- ⚠️ 회귀 성능 평가 미완료
- ⚠️ 시스템 성능 평가 미완료
- ⚠️ 시각화 분석 미완료

**목표 달성률:** 2/9 (22.2%)

**프로덕션 배포 가능 여부:** ❌ **불가**

LSTM 모델의 False Positive Rate가 100%로 프로덕션 환경에서 사용할 수 없습니다. 모델 재학습 및 개선이 필요합니다.

---

## 13. 평가 실행 일지

### 13.1 실행 시간 및 순서

| 순서 | 평가 항목 | 실행 시간 | 결과 |
|------|----------|----------|------|
| 1 | LSTM 분류 성능 평가 | 2025-11-17 20:28:46 | ✅ 완료 |
| 2 | Isolation Forest 이상 탐지 평가 | 2025-11-17 20:25:33 | ✅ 완료 |
| 3 | 두 모델 통합 평가 | 2025-11-17 20:29:41 | ✅ 완료 |

### 13.2 최종 통계

- **총 평가 항목:** 3개
- **완료 항목:** 3개
- **미완료 항목:** 0개 (추가 평가 필요 항목 제외)
- **평가 실행 시간:** 약 1분

---

**보고서 생성일:** 2025년 11월 17일  
**최종 업데이트:** 2025년 11월 17일 20:35  
**생성자:** CareLink AI Service 평가 파이프라인

