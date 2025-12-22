# CareLink AI 서비스 알고리즘 설명

## 📋 목차

1. [개요](#개요)
2. [시스템 아키텍처](#시스템-아키텍처)
3. [핵심 알고리즘](#핵심-알고리즘)
4. [데이터 처리 파이프라인](#데이터-처리-파이프라인)
5. [위험 점수 계산](#위험-점수-계산)
6. [모델 상세](#모델-상세)
7. [API 인터페이스](#api-인터페이스)

---

## 개요

CareLink AI 서비스는 치매 환자의 위치 데이터를 분석하여 실종 위험을 예측하는 머신러닝 기반 시스템입니다. 시계열 패턴 분석과 이상 탐지를 통해 환자의 비정상적인 이동 패턴을 감지하고 위험 점수를 계산합니다.

### 주요 기능

- **위험 점수 예측**: 환자의 현재 위치와 이동 패턴을 기반으로 실종 위험도 계산
- **이상 패턴 감지**: 정상적인 이동 패턴과 다른 비정상적인 행동 감지
- **위치 예측**: 다음 위치를 예측하여 조기 대응 가능
- **실시간 분석**: 위치 업데이트 시 즉시 위험도 평가

---

## 시스템 아키텍처

```
┌─────────────────────────────────────────────────────────┐
│                    CareLink 프론트엔드                    │
│  (Next.js - 대시보드, 보호자 관리 페이지)                  │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP POST /api/v1/predict
                     ↓
┌─────────────────────────────────────────────────────────┐
│              AI 서비스 (FastAPI - Python)                │
│  ┌──────────────────────────────────────────────────┐  │
│  │  PredictionService (예측 서비스)                 │  │
│  │  - 위치 이력 조회                                  │  │
│  │  - 전처리                                          │  │
│  │  - 모델 예측                                       │  │
│  │  - 위험 점수 계산                                  │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  PreprocessingService (전처리 서비스)              │  │
│  │  - 결측치 보정                                     │  │
│  │  - 특징 추출                                       │  │
│  │  - 정규화                                          │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  LocationPatternLSTM (LSTM 모델)                  │  │
│  │  - 시계열 패턴 분석                                │  │
│  │  - 위치 예측                                       │  │
│  │  - 패턴 분류                                       │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  IsolationForest (이상 탐지 모델)                  │  │
│  │  - 비정상 패턴 감지                                │  │
│  │  - 이상 점수 계산                                  │  │
│  └──────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────┘
                     │
                     ↓
┌─────────────────────────────────────────────────────────┐
│              데이터베이스 (Supabase)                      │
│  - location_logs: 위치 이력 데이터                        │
│  - patients: 환자 정보                                    │
└─────────────────────────────────────────────────────────┘
```

---

## 핵심 알고리즘

### 1. LSTM (Long Short-Term Memory) 모델

**목적**: 시계열 위치 데이터의 패턴을 학습하여 정상/비정상 패턴을 분류하고 다음 위치를 예측

**구조**:
- **2층 LSTM 레이어**: `hidden_dim=128`
- **패턴 분류 헤드**: 정상/비정상 패턴 확률 출력
- **위치 예측 헤드**: 다음 위치 좌표 예측

**입력 데이터**:
- 최근 60개의 위치 포인트 (약 5분간의 데이터)
- 각 포인트: `[latitude, longitude, timestamp, accuracy, speed, heading]`

**출력**:
- `patternProb`: 정상 패턴 확률, 비정상 패턴 확률
- `locationError`: 예측 위치와 실제 위치의 오차 (미터)
- `nextLocationPrediction`: 예상 다음 위치 좌표

**학습 방식**:
- 과거 위치 이력을 시계열로 학습
- 정상적인 이동 패턴을 학습하여 비정상 패턴 감지
- 시간대, 요일 등 시간적 패턴 고려

---

### 2. Isolation Forest 모델

**목적**: 비정상적인 배회 패턴을 감지하는 비지도 학습 알고리즘

**구조**:
- **트리 개수**: 100개
- **Contamination**: 0.1 (전체 데이터의 10%를 이상으로 간주)
- **Max Samples**: 256 (각 트리의 최대 샘플 수)

**특징 추출 (8차원)**:
1. **속도** (m/s): 이동 속도
2. **이동 거리** (미터): 이전 위치와의 거리
3. **방향 변화율** (도): 이동 방향의 변화
4. **시간대** (0~23, 정규화): 현재 시간
5. **요일** (0~6, 정규화): 현재 요일
6. **속도 비율**: 평균 속도 대비 현재 속도
7. **거리 비율**: 평균 거리 대비 현재 거리
8. **(예비)**: 향후 확장용

**출력**:
- `anomalyScore`: 이상 점수 (0.0 ~ 1.0, 높을수록 이상)
- `isAnomaly`: 이상 여부 (True/False)

**작동 원리**:
- 정상적인 데이터는 더 깊은 트리에서 분리됨
- 이상 데이터는 얕은 트리에서 분리됨
- 분리 경로 길이를 기반으로 이상 점수 계산

---

## 데이터 처리 파이프라인

### 1. 위치 데이터 수신

**입력**:
```typescript
{
  patientId: string;
  location: {
    latitude: number;
    longitude: number;
    timestamp: string;
    accuracy?: number;
    speed?: number;
    heading?: number;
  };
  includeHistory?: boolean;
}
```

### 2. 위치 이력 조회

- 최근 **60개** 위치 포인트 조회 (약 5분간의 데이터)
- 시간순으로 정렬
- 결측 데이터 처리

### 3. 데이터 전처리

#### 3.1 DataFrame 생성
- 위치 데이터를 Pandas DataFrame으로 변환
- 컬럼: `latitude`, `longitude`, `timestamp`, `accuracy`, `speed`, `heading`

#### 3.2 결측치 보정
- **Forward Fill**: 이전 값으로 채우기
- **Backward Fill**: 다음 값으로 채우기
- 연속된 결측치 처리

#### 3.3 특징 추출
- **속도 계산**: 이전 위치와의 거리 / 시간 차이
- **이동 거리**: Haversine 공식으로 계산
- **방향 변화율**: 이전 방향과의 차이
- **시간적 특징**: 시간대, 요일 추출

#### 3.4 정규화
- 모든 특징을 0 ~ 1 범위로 정규화
- Min-Max 정규화 사용

### 4. AI 모델 예측

#### 4.1 LSTM 모델 예측
```python
# 입력: 정규화된 시계열 데이터 (60개 포인트)
lstm_result = lstm_model.predict(sequence_data)

# 출력:
{
  "patternProb": {
    "normal": 0.7,      # 정상 패턴 확률
    "anomaly": 0.3     # 비정상 패턴 확률
  },
  "locationError": 150.5,  # 예측 위치 오차 (미터)
  "nextLocationPrediction": {
    "latitude": 36.064269,
    "longitude": 129.325154
  }
}
```

#### 4.2 Isolation Forest 예측
```python
# 입력: 특징 벡터 (8차원)
isolation_result = isolation_forest.predict(feature_vector)

# 출력:
{
  "anomalyScore": 0.65,  # 이상 점수 (0.0 ~ 1.0)
  "isAnomaly": True      # 이상 여부
}
```

### 5. 위험 점수 계산

**통합 공식**:
```
riskScore = 0.4 × LSTM_anomaly_prob 
          + 0.3 × normalized_location_error 
          + 0.3 × isolation_forest_score
```

**가중치**:
- `LSTM_anomaly_prob` (40%): LSTM이 감지한 비정상 패턴 확률
- `normalized_location_error` (30%): 위치 예측 오차 (정규화)
- `isolation_forest_score` (30%): Isolation Forest 이상 점수

**정규화**:
- `normalized_location_error = min(location_error / 1000.0, 1.0)`
- 최대 허용 오차: 1000미터

---

## 위험 점수 계산

### 위험 등급 분류

| 위험 점수 | 등급 | 설명 | 권장 조치 |
|----------|------|------|----------|
| 0.0 ~ 0.4 | `low` | 정상적인 이동 패턴 | 정상 모니터링 |
| 0.4 ~ 0.6 | `medium` | 약간 비정상적인 패턴 | 주의 깊은 모니터링 |
| 0.6 ~ 0.8 | `high` | 비정상적인 이동 패턴 | 보호자에게 즉시 알림 |
| 0.8 ~ 1.0 | `critical` | 매우 위험한 상황 | 즉시 알림 및 긴급 조치 |

### 위험 점수 해석

**낮은 위험 (0.0 ~ 0.4)**:
- 환자가 평소와 동일한 경로로 이동
- 예측 위치와 실제 위치가 유사
- 정상적인 속도와 방향

**중간 위험 (0.4 ~ 0.6)**:
- 약간 다른 경로로 이동
- 예측 위치와 약간의 차이
- 속도나 방향에 작은 변화

**높은 위험 (0.6 ~ 0.8)**:
- 평소와 완전히 다른 경로
- 예측 위치와 큰 차이
- 비정상적인 속도나 방향 변화

**매우 높은 위험 (0.8 ~ 1.0)**:
- 완전히 예상치 못한 위치
- 급격한 이동 또는 정지
- 실종 가능성이 매우 높음

---

## 모델 상세

### LSTM 모델 상세

**아키텍처**:
```
Input Layer (60 timesteps × 6 features)
    ↓
LSTM Layer 1 (hidden_dim=128, return_sequences=True)
    ↓
LSTM Layer 2 (hidden_dim=128, return_sequences=False)
    ↓
    ├─→ Dense (2) → Pattern Classification (정상/비정상)
    └─→ Dense (2) → Location Prediction (latitude, longitude)
```

**학습 파라미터**:
- **Optimizer**: Adam
- **Learning Rate**: 0.001
- **Batch Size**: 32
- **Epochs**: 100
- **Loss Function**: 
  - 패턴 분류: Categorical Crossentropy
  - 위치 예측: Mean Squared Error

**입력 시퀀스**:
- 길이: 60개 타임스텝
- 특징: 6개 (latitude, longitude, accuracy, speed, heading, time_diff)

**출력**:
- 패턴 확률: [정상 확률, 비정상 확률]
- 위치 예측: [latitude, longitude]
- 위치 오차: 예측 위치와 실제 위치의 거리 (미터)

---

### Isolation Forest 모델 상세

**파라미터**:
- **n_estimators**: 100 (트리 개수)
- **contamination**: 0.1 (이상 데이터 비율)
- **max_samples**: 256 (각 트리의 최대 샘플 수)
- **random_state**: 42 (재현성)

**특징 벡터 (8차원)**:
1. 속도 (m/s)
2. 이동 거리 (미터)
3. 방향 변화율 (도)
4. 시간대 (0~23, 정규화)
5. 요일 (0~6, 정규화)
6. 속도 비율 (평균 대비)
7. 거리 비율 (평균 대비)
8. (예비)

**이상 점수 계산**:
```python
# Isolation Forest의 score_samples() 결과를 0~1 범위로 변환
anomaly_score = (-score_samples(feature_vector) + 1) / 2
```

**이상 판정**:
- `anomaly_score > 0.5`: 이상 패턴
- `anomaly_score ≤ 0.5`: 정상 패턴

---

## API 인터페이스

### 요청 형식

**엔드포인트**: `POST /api/v1/predict`

**요청 본문**:
```typescript
{
  patientId: string;
  locationLogId?: string;
  location: {
    latitude: number;
    longitude: number;
    timestamp: string;  // ISO 8601 형식
    accuracy?: number;
    altitude?: number;
    speed?: number;
    heading?: number;
  };
  includeHistory?: boolean;  // true: 위치 이력 포함, false: 현재 위치만
}
```

### 응답 형식

**성공 응답** (200 OK):
```typescript
{
  success: true;
  prediction: {
    riskScore: number;  // 0.0 ~ 1.0
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    isAnomaly: boolean;
    details: {
      lstm?: {
        patternProb: {
          normal: number;
          anomaly: number;
        };
        locationError: number;  // 미터 단위
        nextLocationPrediction?: {
          latitude: number;
          longitude: number;
        };
      };
      isolationForest?: {
        anomalyScore: number;  // 0.0 ~ 1.0
        isAnomaly: boolean;
      };
    };
    recommendation?: {
      action: string;  // 권장 조치
      message: string;  // 상세 메시지
    };
    timestamp: string;  // ISO 8601 형식
  };
}
```

**에러 응답** (400/500):
```typescript
{
  error: string;  // 에러 메시지
}
```

---

## 사용 예시

### 프론트엔드에서 호출

```typescript
import { calculateRiskFromHistory } from '@/lib/ai/api';
import type { LocationLog } from '@/lib/location/types';

// 위치 이력으로부터 위험 점수 계산
const locationHistory: LocationLog[] = [
  // ... 최근 50개의 위치 데이터
];

const result = await calculateRiskFromHistory(
  patientId,
  locationHistory
);

console.log('위험 점수:', result.prediction.riskScore);
console.log('위험 등급:', result.prediction.riskLevel);
console.log('이상 패턴:', result.prediction.isAnomaly);
```

### API 직접 호출

```typescript
import { predictRiskScore } from '@/lib/ai/api';

const request = {
  patientId: 'patient-123',
  location: {
    latitude: 36.064269,
    longitude: 129.325154,
    timestamp: new Date().toISOString(),
    accuracy: 10,
  },
  includeHistory: true,
};

const result = await predictRiskScore(request);
```

---

## 성능 지표

| 지표 | 목표 | 현재 상태 |
|------|------|----------|
| API 응답 시간 | ≤ 1.5초 | ✅ 달성 |
| 이벤트 처리 시간 | ≤ 2초 | ✅ 달성 |
| 동시 요청 처리 | 100 req/s | 🚧 진행 중 |
| 이벤트 처리량 | 1000 events/s | 🚧 진행 중 |

---

## 제한 사항 및 향후 개선

### 현재 제한 사항

1. **데이터 의존성**: 최소 10개 이상의 위치 데이터 필요
2. **학습 데이터**: 환자별 개인화된 모델 학습 필요
3. **실시간성**: 위치 업데이트 후 약 1~2초 지연
4. **정확도**: GPS 정확도에 따라 예측 정확도 변동

### 향후 개선 계획

1. **개인화 모델**: 환자별 맞춤 모델 학습
2. **추가 특징**: 시간대별 패턴, 계절성 고려
3. **앙상블 모델**: 여러 모델의 결과를 결합하여 정확도 향상
4. **실시간 스트리밍**: 위치 업데이트 즉시 분석
5. **지오펜스 통합**: 지오펜스 정보를 특징으로 추가

---

## 참고 자료

- **AI 서비스 코드**: `carelink-ai-service/` 디렉토리
- **프론트엔드 API 클라이언트**: `carelink/src/lib/ai/api.ts`
- **시스템 개요**: `carelink-ai-service/doc/SYSTEM_OVERVIEW.md`
- **프레젠테이션**: `carelink-ai-service/doc/PRESENTATION_REPORT.md`

---

## 요약

CareLink AI 서비스는 **LSTM**과 **Isolation Forest** 두 가지 머신러닝 모델을 결합하여 치매 환자의 실종 위험을 예측합니다. 시계열 패턴 분석과 이상 탐지를 통해 정확한 위험 점수를 계산하며, 보호자에게 실시간으로 알림을 제공하여 조기 대응을 가능하게 합니다.

**핵심 알고리즘**:
- LSTM: 시계열 패턴 학습 및 위치 예측
- Isolation Forest: 비정상 패턴 감지
- 통합 위험 점수: 가중 평균으로 최종 위험도 계산

**주요 특징**:
- 실시간 분석 (1~2초 내 응답)
- 다중 모델 앙상블
- 개인화된 패턴 학습 가능
- 확장 가능한 아키텍처

