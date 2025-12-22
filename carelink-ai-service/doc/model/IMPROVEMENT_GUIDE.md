# 모델 개선 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [개요](#개요)
2. [성능 분석](#성능-분석)
3. [하이퍼파라미터 튜닝](#하이퍼파라미터-튜닝)
4. [모델 아키텍처 개선](#모델-아키텍처-개선)
5. [데이터 개선](#데이터-개선)
6. [앙상블 방법](#앙상블-방법)
7. [개선 체크리스트](#개선-체크리스트)

---

## 개요

이 가이드는 학습된 모델의 성능을 분석하고 개선하는 방법을 설명합니다.

### 개선 목표

- **정확도 향상**: 93% → 95% 이상
- **False Positive Rate 감소**: 10% → 5% 이하
- **응답 시간 최적화**: 1.5초 → 1.0초 이하
- **일반화 성능 향상**: 과적합 방지

---

## 성능 분석

### 1. 성능 메트릭 확인

**Windows (PowerShell):**
```powershell
# 성능 리포트 생성
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/performance_report.json
```

**Linux/Mac (Bash):**
```bash
# 성능 리포트 생성
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/performance_report.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/performance_report.json && echo "성능 메트릭 확인 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_model.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/performance_report.json && echo "성능 메트릭 확인 완료"
```

### 2. 혼동 행렬 분석

**Windows (PowerShell):**
```powershell
# 혼동 행렬 생성
python scripts/analyze_confusion_matrix.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/confusion_matrix.png
```

**Linux/Mac (Bash):**
```bash
# 혼동 행렬 생성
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

### 3. 오류 분석

**Windows (PowerShell):**
```powershell
# 오류 케이스 분석
python scripts/analyze_errors.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json
```

**Linux/Mac (Bash):**
```bash
# 오류 케이스 분석
python scripts/analyze_errors.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/analyze_errors.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json && echo "오류 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/analyze_errors.py --model-path models/location_pattern_lstm.pth --test-data data/test/ --output results/error_analysis.json && echo "오류 분석 완료"
```

### 4. 주요 문제점 식별

#### 문제 1: 과적합 (Overfitting)

**증상:**
- 학습 정확도는 높지만 검증 정확도가 낮음
- 학습 손실은 감소하지만 검증 손실이 증가

**해결 방법:**
- Dropout 비율 증가
- 데이터 증강
- 조기 종료 (Early Stopping)
- 정규화 강화

#### 문제 2: 과소적합 (Underfitting)

**증상:**
- 학습 정확도와 검증 정확도 모두 낮음
- 모델이 데이터를 충분히 학습하지 못함

**해결 방법:**
- 모델 복잡도 증가 (레이어 수, hidden dimension)
- 학습률 조정
- 학습 에포크 수 증가
- 더 많은 데이터 수집

#### 문제 3: 클래스 불균형

**증상:**
- 정상 패턴은 잘 예측하지만 비정상 패턴은 잘 예측하지 못함
- Precision과 Recall의 큰 차이

**해결 방법:**
- 클래스 가중치 조정
- SMOTE 등 오버샘플링 기법
- 데이터 수집 균형화

---

## 하이퍼파라미터 튜닝

### 1. 그리드 서치 (Grid Search)

**Windows (PowerShell):**
```powershell
# 하이퍼파라미터 그리드 서치
python scripts/hyperparameter_tuning.py --method grid --param-grid config/hyperparameter_grid.json --output results/hyperparameter_tuning.json
```

**Linux/Mac (Bash):**
```bash
# 하이퍼파라미터 그리드 서치
python scripts/hyperparameter_tuning.py --method grid --param-grid config/hyperparameter_grid.json --output results/hyperparameter_tuning.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/hyperparameter_tuning.py --method grid --param-grid config/hyperparameter_grid.json --output results/hyperparameter_tuning.json && echo "그리드 서치 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/hyperparameter_tuning.py --method grid --param-grid config/hyperparameter_grid.json --output results/hyperparameter_tuning.json && echo "그리드 서치 완료"
```

**하이퍼파라미터 그리드 예시:**
```json
{
  "learning_rate": [0.001, 0.0001, 0.00001],
  "hidden_dim": [64, 128, 256],
  "num_layers": [1, 2, 3],
  "dropout": [0.1, 0.2, 0.3],
  "batch_size": [16, 32, 64]
}
```

### 2. 랜덤 서치 (Random Search)

**Windows (PowerShell):**
```powershell
# 하이퍼파라미터 랜덤 서치
python scripts/hyperparameter_tuning.py --method random --n-trials 50 --output results/hyperparameter_tuning.json
```

**Linux/Mac (Bash):**
```bash
# 하이퍼파라미터 랜덤 서치
python scripts/hyperparameter_tuning.py --method random --n-trials 50 --output results/hyperparameter_tuning.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/hyperparameter_tuning.py --method random --n-trials 50 --output results/hyperparameter_tuning.json && echo "랜덤 서치 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/hyperparameter_tuning.py --method random --n-trials 50 --output results/hyperparameter_tuning.json && echo "랜덤 서치 완료"
```

### 3. 베이지안 최적화 (Bayesian Optimization)

**Windows (PowerShell):**
```powershell
# Optuna를 사용한 베이지안 최적화
python scripts/hyperparameter_tuning.py --method bayesian --n-trials 100 --output results/hyperparameter_tuning.json
```

**Linux/Mac (Bash):**
```bash
# Optuna를 사용한 베이지안 최적화
python scripts/hyperparameter_tuning.py --method bayesian --n-trials 100 --output results/hyperparameter_tuning.json
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/hyperparameter_tuning.py --method bayesian --n-trials 100 --output results/hyperparameter_tuning.json && echo "베이지안 최적화 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/hyperparameter_tuning.py --method bayesian --n-trials 100 --output results/hyperparameter_tuning.json && echo "베이지안 최적화 완료"
```

### 4. 학습률 스케줄링

```python
# 학습률 스케줄러 예시
from torch.optim.lr_scheduler import ReduceLROnPlateau, CosineAnnealingLR

# ReduceLROnPlateau: 검증 손실이 개선되지 않으면 학습률 감소
# 주의: PyTorch 2.0+ 버전에서는 verbose 파라미터가 제거됨
scheduler = ReduceLROnPlateau(
    optimizer,
    mode='min',
    factor=0.5,
    patience=5
)

# CosineAnnealingLR: 코사인 함수에 따라 학습률 감소
scheduler = CosineAnnealingLR(
    optimizer,
    T_max=100,
    eta_min=1e-6
)
```

---

## 모델 아키텍처 개선

### 1. LSTM 모델 개선

#### 개선 방안 1: 양방향 LSTM (Bidirectional LSTM)

```python
# app/models/lstm_model.py
class LocationPatternLSTM(nn.Module):
    def __init__(self, ...):
        # 양방향 LSTM 사용
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            bidirectional=True,  # 양방향 추가
            batch_first=True,
        )
```

#### 개선 방안 2: Attention 메커니즘 추가

```python
class LocationPatternLSTM(nn.Module):
    def __init__(self, ...):
        # Attention 레이어 추가
        self.attention = nn.MultiheadAttention(
            embed_dim=hidden_dim,
            num_heads=8,
        )
    
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        # Attention 적용
        attn_out, _ = self.attention(lstm_out, lstm_out, lstm_out)
        # ...
```

#### 개선 방안 3: Residual Connection 추가

```python
class LocationPatternLSTM(nn.Module):
    def forward(self, x):
        lstm_out, _ = self.lstm(x)
        # Residual connection
        lstm_out = lstm_out + x  # Skip connection
        # ...
```

### 2. Isolation Forest 개선

#### 개선 방안 1: 파라미터 최적화

```python
# contamination 값 조정
contamination_values = [0.05, 0.1, 0.15, 0.2]

# n_estimators 증가
n_estimators_values = [100, 200, 300, 500]
```

#### 개선 방안 2: 특징 엔지니어링

```python
# 추가 특징 추출
def extract_enhanced_features(df):
    features = []
    
    # 기존 특징
    features.append(df["speed"].values)
    features.append(df["distance"].values)
    
    # 추가 특징
    # 이동 거리 표준편차
    features.append(df["distance"].rolling(10).std().values)
    
    # 속도 변화율
    features.append(df["speed"].diff().values)
    
    # 시간대별 패턴
    features.append(np.sin(2 * np.pi * df["hour"] / 24))
    features.append(np.cos(2 * np.pi * df["hour"] / 24))
    
    return np.column_stack(features)
```

---

## 데이터 개선

### 1. 데이터 증강 (Data Augmentation)

```python
# scripts/augment_data.py
def augment_location_data(df):
    """위치 데이터 증강"""
    augmented = []
    
    # 노이즈 추가
    noise_df = df.copy()
    noise_df["latitude"] += np.random.normal(0, 0.0001, len(df))
    noise_df["longitude"] += np.random.normal(0, 0.0001, len(df))
    augmented.append(noise_df)
    
    # 시간 이동
    time_shift_df = df.copy()
    time_shift_df["timestamp"] += pd.Timedelta(hours=1)
    augmented.append(time_shift_df)
    
    # 속도 스케일링
    speed_scale_df = df.copy()
    speed_scale_df["speed"] *= np.random.uniform(0.8, 1.2)
    augmented.append(speed_scale_df)
    
    return augmented
```

### 2. 데이터 정제

**Windows (PowerShell):**
```powershell
# 이상치 제거
python scripts/clean_data.py --input data/train/ --output data/train_cleaned/ --remove-outliers --z-score-threshold 3
```

**Linux/Mac (Bash):**
```bash
# 이상치 제거
python scripts/clean_data.py --input data/train/ --output data/train_cleaned/ --remove-outliers --z-score-threshold 3
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/clean_data.py --input data/train/ --output data/train_cleaned/ --remove-outliers --z-score-threshold 3 && echo "데이터 정제 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/clean_data.py --input data/train/ --output data/train_cleaned/ --remove-outliers --z-score-threshold 3 && echo "데이터 정제 완료"
```

### 3. 데이터 균형화

**Windows (PowerShell):**
```powershell
# 클래스 불균형 해소
python scripts/balance_data.py --input data/train/ --output data/train_balanced/ --method smote --target-ratio 1.0
```

**Linux/Mac (Bash):**
```bash
# 클래스 불균형 해소
python scripts/balance_data.py --input data/train/ --output data/train_balanced/ --method smote --target-ratio 1.0
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/balance_data.py --input data/train/ --output data/train_balanced/ --method smote --target-ratio 1.0 && echo "데이터 균형화 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/balance_data.py --input data/train/ --output data/train_balanced/ --method smote --target-ratio 1.0 && echo "데이터 균형화 완료"
```

---

## 앙상블 방법

### 1. 모델 앙상블

```python
# scripts/ensemble_models.py
class ModelEnsemble:
    def __init__(self):
        self.models = [
            load_model("models/lstm_v1.pth"),
            load_model("models/lstm_v2.pth"),
            load_model("models/lstm_v3.pth"),
        ]
        self.weights = [0.4, 0.3, 0.3]  # 가중치
    
    def predict(self, x):
        predictions = [model(x) for model in self.models]
        # 가중 평균
        ensemble_pred = sum(
            w * pred for w, pred in zip(self.weights, predictions)
        )
        return ensemble_pred
```

### 2. 스태킹 (Stacking)

```python
# 1단계: 여러 모델로 예측
base_predictions = [
    lstm_model.predict(x),
    isolation_forest.predict(x),
    xgboost_model.predict(x),
]

# 2단계: 메타 모델로 결합
meta_features = np.column_stack(base_predictions)
final_prediction = meta_model.predict(meta_features)
```

---

## 개선 체크리스트

### 성능 분석

- [ ] 현재 성능 메트릭 확인
- [ ] 혼동 행렬 분석
- [ ] 오류 케이스 식별
- [ ] 문제점 분류 (과적합/과소적합/클래스 불균형)

### 하이퍼파라미터 튜닝

- [ ] 학습률 최적화
- [ ] 배치 크기 조정
- [ ] 모델 크기 조정
- [ ] 정규화 파라미터 조정

### 모델 아키텍처

- [ ] 양방향 LSTM 검토
- [ ] Attention 메커니즘 추가 검토
- [ ] Residual connection 추가 검토
- [ ] 특징 엔지니어링 개선

### 데이터 개선

- [ ] 데이터 증강 적용
- [ ] 이상치 제거
- [ ] 클래스 균형화
- [ ] 더 많은 데이터 수집

### 앙상블

- [ ] 모델 앙상블 검토
- [ ] 스태킹 방법 검토
- [ ] 가중치 최적화

### 검증

- [ ] 개선된 모델 테스트
- [ ] 성능 메트릭 재측정
- [ ] A/B 테스트 수행

---

## 개선 프로세스

### 1. 현재 상태 분석

**Windows (PowerShell):**
```powershell
# 1. 성능 평가
python scripts/evaluate_model.py --model-path models/current_model.pth

# 2. 문제점 식별
python scripts/analyze_errors.py --model-path models/current_model.pth
```

**Linux/Mac (Bash):**
```bash
# 1. 성능 평가
python scripts/evaluate_model.py --model-path models/current_model.pth

# 2. 문제점 식별
python scripts/analyze_errors.py --model-path models/current_model.pth
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/evaluate_model.py --model-path models/current_model.pth; python scripts/analyze_errors.py --model-path models/current_model.pth && echo "상태 분석 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/evaluate_model.py --model-path models/current_model.pth && python scripts/analyze_errors.py --model-path models/current_model.pth && echo "상태 분석 완료"
```

### 2. 개선 방안 수립

- 성능 분석 결과 기반으로 개선 방안 결정
- 우선순위 설정
- 실험 계획 수립

### 3. 실험 실행

**Windows (PowerShell):**
```powershell
# 개선 실험 실행
python scripts/run_improvement_experiments.py --config config/improvement_experiments.json --output results/experiments/
```

**Linux/Mac (Bash):**
```bash
# 개선 실험 실행
python scripts/run_improvement_experiments.py --config config/improvement_experiments.json --output results/experiments/
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/run_improvement_experiments.py --config config/improvement_experiments.json --output results/experiments/ && echo "실험 실행 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/run_improvement_experiments.py --config config/improvement_experiments.json --output results/experiments/ && echo "실험 실행 완료"
```

### 4. 결과 비교

**Windows (PowerShell):**
```powershell
# 실험 결과 비교
python scripts/compare_experiments.py --experiments-dir results/experiments/ --output results/comparison_report.md
```

**Linux/Mac (Bash):**
```bash
# 실험 결과 비교
python scripts/compare_experiments.py --experiments-dir results/experiments/ --output results/comparison_report.md
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/compare_experiments.py --experiments-dir results/experiments/ --output results/comparison_report.md && echo "결과 비교 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/compare_experiments.py --experiments-dir results/experiments/ --output results/comparison_report.md && echo "결과 비교 완료"
```

### 5. 최적 모델 선택 및 배포

**Windows (PowerShell):**
```powershell
# 최적 모델 선택
python scripts/select_best_model.py --experiments-dir results/experiments/ --output models/best_model.pth

# 모델 배포
python scripts/deploy_model.py --model-path models/best_model.pth --version 1.1.0
```

**Linux/Mac (Bash):**
```bash
# 최적 모델 선택
python scripts/select_best_model.py --experiments-dir results/experiments/ --output models/best_model.pth

# 모델 배포
python scripts/deploy_model.py --model-path models/best_model.pth --version 1.1.0
```

**한 줄 명령어 (PowerShell):**
```powershell
python scripts/select_best_model.py --experiments-dir results/experiments/ --output models/best_model.pth; python scripts/deploy_model.py --model-path models/best_model.pth --version 1.1.0 && echo "모델 배포 완료"
```

**한 줄 명령어 (Bash):**
```bash
python scripts/select_best_model.py --experiments-dir results/experiments/ --output models/best_model.pth && python scripts/deploy_model.py --model-path models/best_model.pth --version 1.1.0 && echo "모델 배포 완료"
```

---

## 다음 단계

모델 개선이 완료되면 다음 단계를 진행하세요:

1. [성능 평가 가이드](./EVALUATION_GUIDE.md) - 상세 성능 평가
2. [모델 배포 가이드](./DEPLOYMENT_GUIDE.md) - 프로덕션 배포

---

## 참고 자료

- [모델 학습 가이드](./TRAINING_GUIDE.md)
- [모델 테스트 가이드](./TESTING_GUIDE.md)
- [시스템 개요](../SYSTEM_OVERVIEW.md)

