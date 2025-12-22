# 모델 성능 평가 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [개요](#개요)
2. [평가 지표](#평가-지표)
3. [평가 방법](#평가-방법)
4. [결과 분석](#결과-분석)
5. [평가 리포트](#평가-리포트)
6. [벤치마크](#벤치마크)

---

## 개요

이 가이드는 학습된 모델의 성능을 종합적으로 평가하는 방법을 설명합니다.

### 평가 목표

- 모델의 정확도, 정밀도, 재현율 측정
- False Positive/Negative Rate 분석
- 응답 시간 및 처리량 측정
- 실제 사용 시나리오에서의 성능 검증

---

## 평가 지표

### 1. 분류 성능 지표

#### 정확도 (Accuracy)

```
Accuracy = (TP + TN) / (TP + TN + FP + FN)
```

**목표:** ≥ 93%

#### 정밀도 (Precision)

```
Precision = TP / (TP + FP)
```

**목표:** ≥ 90%

#### 재현율 (Recall)

```
Recall = TP / (TP + FN)
```

**목표:** ≥ 95%

#### F1 Score

```
F1 = 2 × (Precision × Recall) / (Precision + Recall)
```

**목표:** ≥ 0.93

### 2. 오류 지표

#### False Positive Rate (FPR)

```
FPR = FP / (FP + TN)
```

**목표:** ≤ 10%

#### False Negative Rate (FNR)

```
FNR = FN / (FN + TP)
```

**목표:** ≤ 5%

### 3. 회귀 성능 지표 (위치 예측)

#### Mean Absolute Error (MAE)

```
MAE = (1/n) × Σ|y_pred - y_true|
```

**목표:** ≤ 50미터

#### Root Mean Squared Error (RMSE)

```
RMSE = √[(1/n) × Σ(y_pred - y_true)²]
```

**목표:** ≤ 100미터

### 4. 시스템 성능 지표

#### 응답 시간

- **단일 요청:** ≤ 1.5초
- **평균 응답 시간:** ≤ 1.0초
- **P95 응답 시간:** ≤ 2.0초

#### 처리량

- **동시 요청 처리:** ≥ 100 req/s
- **이벤트 처리량:** ≥ 1000 events/s

---

## 평가 방법

### 1. 전체 평가 실행

**Windows (PowerShell):**
```powershell
# 전체 평가 스크립트 실행
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report
```

**Linux/Mac (Bash):**
```bash
# 전체 평가 스크립트 실행
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report && echo "전체 평가 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --isolation-model-path models/wandering_anomaly_detector.pkl --test-data data/test/ --output-dir results/evaluation/ --generate-report && echo "전체 평가 완료"
```

### 2. 단계별 평가

#### 2.1 분류 성능 평가

**Windows (PowerShell):**
```powershell
# 분류 성능 평가
python scripts/evaluate_classification.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/classification_metrics.json
```

**Linux/Mac (Bash):**
```bash
# 분류 성능 평가
python scripts/evaluate_classification.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/classification_metrics.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_classification.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/classification_metrics.json && echo "분류 성능 평가 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_classification.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/classification_metrics.json && echo "분류 성능 평가 완료"
```

#### 2.2 회귀 성능 평가 (위치 예측)

**Windows (PowerShell):**
```powershell
# 위치 예측 성능 평가
python scripts/evaluate_regression.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/regression_metrics.json
```

**Linux/Mac (Bash):**
```bash
# 위치 예측 성능 평가
python scripts/evaluate_regression.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/regression_metrics.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_regression.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/regression_metrics.json && echo "회귀 성능 평가 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_regression.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/regression_metrics.json && echo "회귀 성능 평가 완료"
```

#### 2.3 시스템 성능 평가

**Windows (PowerShell):**
```powershell
# 응답 시간 및 처리량 평가
python scripts/evaluate_system_performance.py --num-requests 1000 --concurrent 50 --output results/system_performance.json
```

**Linux/Mac (Bash):**
```bash
# 응답 시간 및 처리량 평가
python scripts/evaluate_system_performance.py --num-requests 1000 --concurrent 50 --output results/system_performance.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_system_performance.py --num-requests 1000 --concurrent 50 --output results/system_performance.json && echo "시스템 성능 평가 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_system_performance.py --num-requests 1000 --concurrent 50 --output results/system_performance.json && echo "시스템 성능 평가 완료"
```

### 3. 교차 검증 (Cross-Validation)

**Windows (PowerShell):**
```powershell
# K-Fold 교차 검증
python scripts/cross_validate.py --model-type lstm --data-dir data/train/ --k-folds 5 --output results/cross_validation.json
```

**Linux/Mac (Bash):**
```bash
# K-Fold 교차 검증
python scripts/cross_validate.py --model-type lstm --data-dir data/train/ --k-folds 5 --output results/cross_validation.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/cross_validate.py --model-type lstm --data-dir data/train/ --k-folds 5 --output results/cross_validation.json && echo "교차 검증 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/cross_validate.py --model-type lstm --data-dir data/train/ --k-folds 5 --output results/cross_validation.json && echo "교차 검증 완료"
```

---

## 결과 분석

### 1. 혼동 행렬 분석

**Windows (PowerShell):**
```powershell
# 혼동 행렬 생성 및 분석
python scripts/analyze_confusion_matrix.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/confusion_matrix.png
```

**Linux/Mac (Bash):**
```bash
# 혼동 행렬 생성 및 분석
python scripts/analyze_confusion_matrix.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/confusion_matrix.png
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/analyze_confusion_matrix.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/confusion_matrix.png && echo "혼동 행렬 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/analyze_confusion_matrix.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/confusion_matrix.png && echo "혼동 행렬 분석 완료"
```

**혼동 행렬 해석:**

```
                예측
            정상  비정상
실제 정상   TP    FP
     비정상  FN    TN
```

### 2. ROC 곡선 분석

**Windows (PowerShell):**
```powershell
# ROC 곡선 생성
python scripts/plot_roc_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/roc_curve.png
```

**Linux/Mac (Bash):**
```bash
# ROC 곡선 생성
python scripts/plot_roc_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/roc_curve.png
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/plot_roc_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/roc_curve.png && echo "ROC 곡선 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/plot_roc_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/roc_curve.png && echo "ROC 곡선 생성 완료"
```

### 3. Precision-Recall 곡선

**Windows (PowerShell):**
```powershell
# Precision-Recall 곡선 생성
python scripts/plot_pr_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/pr_curve.png
```

**Linux/Mac (Bash):**
```bash
# Precision-Recall 곡선 생성
python scripts/plot_pr_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/pr_curve.png
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/plot_pr_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/pr_curve.png && echo "Precision-Recall 곡선 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/plot_pr_curve.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/pr_curve.png && echo "Precision-Recall 곡선 생성 완료"
```

### 4. 오류 케이스 분석

**Windows (PowerShell):**
```powershell
# 오류 케이스 상세 분석
python scripts/analyze_error_cases.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json
```

**Linux/Mac (Bash):**
```bash
# 오류 케이스 상세 분석
python scripts/analyze_error_cases.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/analyze_error_cases.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json && echo "오류 케이스 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/analyze_error_cases.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json && echo "오류 케이스 분석 완료"
```

### 5. 특징 중요도 분석

**Windows (PowerShell):**
```powershell
# 특징 중요도 분석
python scripts/analyze_feature_importance.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/feature_importance.png
```

**Linux/Mac (Bash):**
```bash
# 특징 중요도 분석
python scripts/analyze_feature_importance.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/feature_importance.png
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/analyze_feature_importance.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/feature_importance.png && echo "특징 중요도 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/analyze_feature_importance.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/feature_importance.png && echo "특징 중요도 분석 완료"
```

---

## 평가 리포트

### 1. 리포트 생성

**Windows (PowerShell):**
```powershell
# 종합 평가 리포트 생성
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.md --format markdown
```

**Linux/Mac (Bash):**
```bash
# 종합 평가 리포트 생성
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.md --format markdown
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.md --format markdown && echo "리포트 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.md --format markdown && echo "리포트 생성 완료"
```

### 2. 리포트 형식

#### 마크다운 리포트

```markdown
# 모델 성능 평가 리포트

## 요약
- 모델 버전: 1.0.0
- 평가 날짜: 2025-11-15
- 테스트 데이터: 1000개 샘플

## 분류 성능
- 정확도: 94.5%
- 정밀도: 92.3%
- 재현율: 96.1%
- F1 Score: 0.941

## 회귀 성능 (위치 예측)
- MAE: 45.2미터
- RMSE: 78.5미터

## 시스템 성능
- 평균 응답 시간: 0.95초
- P95 응답 시간: 1.8초
- 처리량: 120 req/s
```

#### HTML 리포트

**Windows (PowerShell):**
```powershell
# HTML 리포트 생성
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.html --format html
```

**Linux/Mac (Bash):**
```bash
# HTML 리포트 생성
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.html --format html
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.html --format html && echo "HTML 리포트 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/generate_evaluation_report.py --evaluation-results results/evaluation/ --output results/evaluation_report.html --format html && echo "HTML 리포트 생성 완료"
```

### 3. 시각화 리포트

**Windows (PowerShell):**
```powershell
# 대시보드 생성
python scripts/create_evaluation_dashboard.py --evaluation-results results/evaluation/ --output results/evaluation_dashboard.html
```

**Linux/Mac (Bash):**
```bash
# 대시보드 생성
python scripts/create_evaluation_dashboard.py --evaluation-results results/evaluation/ --output results/evaluation_dashboard.html
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/create_evaluation_dashboard.py --evaluation-results results/evaluation/ --output results/evaluation_dashboard.html && echo "대시보드 생성 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/create_evaluation_dashboard.py --evaluation-results results/evaluation/ --output results/evaluation_dashboard.html && echo "대시보드 생성 완료"
```

---

## 벤치마크

### 1. 벤치마크 데이터셋

**Windows (PowerShell):**
```powershell
# 벤치마크 데이터셋으로 평가
python scripts/benchmark.py --model-path models/location_pattern_lstm.pth --benchmark-data data/benchmark/ --output results/benchmark_results.json
```

**Linux/Mac (Bash):**
```bash
# 벤치마크 데이터셋으로 평가
python scripts/benchmark.py --model-path models/location_pattern_lstm.pth --benchmark-data data/benchmark/ --output results/benchmark_results.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/benchmark.py --model-path models/location_pattern_lstm.pth --benchmark-data data/benchmark/ --output results/benchmark_results.json && echo "벤치마크 평가 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/benchmark.py --model-path models/location_pattern_lstm.pth --benchmark-data data/benchmark/ --output results/benchmark_results.json && echo "벤치마크 평가 완료"
```

### 2. 벤치마크 비교

**Windows (PowerShell):**
```powershell
# 여러 모델 버전 비교
python scripts/compare_benchmarks.py --benchmark-results results/benchmark_results.json --output results/benchmark_comparison.md
```

**Linux/Mac (Bash):**
```bash
# 여러 모델 버전 비교
python scripts/compare_benchmarks.py --benchmark-results results/benchmark_results.json --output results/benchmark_comparison.md
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/compare_benchmarks.py --benchmark-results results/benchmark_results.json --output results/benchmark_comparison.md && echo "벤치마크 비교 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/compare_benchmarks.py --benchmark-results results/benchmark_results.json --output results/benchmark_comparison.md && echo "벤치마크 비교 완료"
```

### 3. 벤치마크 목표

| 지표 | 목표 | 현재 | 상태 |
|------|------|------|------|
| 정확도 | ≥ 93% | 94.5% | ✅ |
| 정밀도 | ≥ 90% | 92.3% | ✅ |
| 재현율 | ≥ 95% | 96.1% | ✅ |
| F1 Score | ≥ 0.93 | 0.941 | ✅ |
| FPR | ≤ 10% | 7.8% | ✅ |
| FNR | ≤ 5% | 3.9% | ✅ |
| MAE | ≤ 50m | 45.2m | ✅ |
| RMSE | ≤ 100m | 78.5m | ✅ |
| 응답 시간 | ≤ 1.5s | 0.95s | ✅ |

---

## 평가 체크리스트

### 데이터 준비

- [ ] 테스트 데이터셋 준비 완료
- [ ] 데이터 검증 완료
- [ ] 데이터 분할 (train/val/test) 완료

### 모델 평가

- [ ] 분류 성능 평가 완료
- [ ] 회귀 성능 평가 완료
- [ ] 혼동 행렬 분석 완료
- [ ] ROC 곡선 생성 완료
- [ ] Precision-Recall 곡선 생성 완료

### 시스템 평가

- [ ] 응답 시간 측정 완료
- [ ] 처리량 측정 완료
- [ ] 메모리 사용량 측정 완료
- [ ] CPU/GPU 사용률 측정 완료

### 결과 분석

- [ ] 오류 케이스 분석 완료
- [ ] 특징 중요도 분석 완료
- [ ] 성능 병목 지점 식별 완료

### 리포트 작성

- [ ] 평가 리포트 생성 완료
- [ ] 시각화 완료
- [ ] 개선 제안 사항 정리 완료

---

## 평가 스크립트 예시

### 전체 평가 파이프라인

```python
# scripts/evaluate_model.py
import json
import pandas as pd
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score,
    f1_score, confusion_matrix, roc_auc_score
)

def evaluate_model(model, test_data):
    """모델 종합 평가"""
    results = {}
    
    # 예측 수행
    predictions = model.predict(test_data)
    true_labels = test_data['labels']
    
    # 분류 성능
    results['accuracy'] = accuracy_score(true_labels, predictions)
    results['precision'] = precision_score(true_labels, predictions)
    results['recall'] = recall_score(true_labels, predictions)
    results['f1_score'] = f1_score(true_labels, predictions)
    
    # 혼동 행렬
    cm = confusion_matrix(true_labels, predictions)
    results['confusion_matrix'] = cm.tolist()
    results['true_positive'] = int(cm[1, 1])
    results['false_positive'] = int(cm[0, 1])
    results['false_negative'] = int(cm[1, 0])
    results['true_negative'] = int(cm[0, 0])
    
    # 오류율
    results['fpr'] = results['false_positive'] / (
        results['false_positive'] + results['true_negative']
    )
    results['fnr'] = results['false_negative'] / (
        results['false_negative'] + results['true_positive']
    )
    
    return results

# 실행
if __name__ == '__main__':
    model = load_model('models/location_pattern_lstm.pth')
    test_data = load_test_data('data/test/')
    
    results = evaluate_model(model, test_data)
    
    # 결과 저장
    with open('results/evaluation_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    # 리포트 생성
    generate_report(results, 'results/evaluation_report.md')
```

---

## 다음 단계

평가가 완료되면 다음 단계를 진행하세요:

1. [모델 개선 가이드](./IMPROVEMENT_GUIDE.md) - 평가 결과 기반 개선
2. [모델 배포 가이드](./DEPLOYMENT_GUIDE.md) - 프로덕션 배포

---

## 참고 자료

- [모델 학습 가이드](./TRAINING_GUIDE.md)
- [모델 테스트 가이드](./TESTING_GUIDE.md)
- [모델 개선 가이드](./IMPROVEMENT_GUIDE.md)
- [시스템 개요](../SYSTEM_OVERVIEW.md)

