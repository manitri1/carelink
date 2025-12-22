# AI 배회 패턴 분석 시스템 설계 문서 (F3)

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼 (CareLink)  
**기능명:** AI 배회 패턴 분석 시스템 (F3)  
**작성일:** 2025년 11월  
**버전:** 1.0  
**참조 문서:** task.md, PRD, FRS

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [아키텍처 설계](#2-아키텍처-설계)
3. [데이터 모델 및 파이프라인](#3-데이터-모델-및-파이프라인)
4. [AI 모델 설계](#4-ai-모델-설계)
5. [API 설계](#5-api-설계)
6. [성능 요구사항](#6-성능-요구사항)
7. [구현 계획](#7-구현-계획)
8. [테스트 계획](#8-테스트-계획)
9. [배포 및 운영](#9-배포-및-운영)

---

## 1. 시스템 개요

### 1.1 목적

치매 환자의 위치 데이터를 분석하여 정상적인 이동 패턴과 비정상적인 배회 패턴을 구분하고, 실종 위험을 조기 감지하여 사전 예방하는 AI 기반 시스템을 구축합니다.

### 1.2 핵심 기능

- **시계열 패턴 분석:** LSTM/GRU 기반 시계열 모델로 환자의 이동 패턴 학습
- **이상 탐지:** Isolation Forest 기반 이상 탐지로 비정상 패턴 감지
- **실시간 예측:** 위치 데이터 수신 시 즉시 위험 점수 계산 (지연 ≤ 1.5초)
- **위험 알림:** 위험 점수가 임계값을 초과하면 보호자에게 즉시 알림

### 1.3 비즈니스 가치

- **실종 예방률:** 85% 이상 달성 목표
- **조기 대응:** 실종 발생 전 위험 상황 감지
- **보호자 안심:** AI 기반 자동 모니터링으로 24시간 보호

---

## 2. 아키텍처 설계

### 2.1 전체 시스템 아키텍처

```
[위치 데이터 수집]
    ↓
[데이터베이스 저장] (Supabase - location_logs)
    ↓
[데이터 전처리 파이프라인]
    ↓
[AI 예측 엔진]
    ├─ LSTM/GRU 모델 (시계열 패턴 분석)
    └─ Isolation Forest (이상 탐지)
    ↓
[위험 점수 계산]
    ↓
[알림 시스템]
    └─ 보호자 알림 (위험 점수 > 임계값)
```

### 2.2 컴포넌트 구조

#### 2.2.1 데이터 수집 계층
- **위치 데이터 수신 API** (`/api/location/receive`)
- **데이터베이스 저장** (Supabase `location_logs` 테이블)
- **실시간 스트리밍** (향후 WebSocket 지원)

#### 2.2.2 데이터 처리 계층
- **데이터 전처리 서비스**
  - 시계열 데이터 정규화
  - 결측치 보정 (최근 5분 평균값)
  - 특징 추출 (속도, 방향, 거리 등)
- **배치 처리 서비스**
  - 일일/주간 패턴 학습 데이터 생성
  - 모델 재학습 스케줄링

#### 2.2.3 AI 예측 계층
- **LSTM/GRU 모델 서버**
  - 시계열 패턴 학습 및 예측
  - 정상 이동 패턴 인식
- **Isolation Forest 모델**
  - 이상 패턴 감지
  - 위험 점수 계산
- **모델 관리 시스템**
  - 모델 버전 관리
  - A/B 테스트 지원

#### 2.2.4 API 계층
- **예측 API** (`/api/ai/predict`)
  - 실시간 위험 점수 계산
  - 이상 패턴 감지 결과 반환
- **모델 관리 API** (`/api/ai/models`)
  - 모델 정보 조회
  - 모델 성능 메트릭

#### 2.2.5 알림 계층
- **알림 서비스**
  - 위험 점수 기반 알림 트리거
  - 다중 채널 알림 (푸시, 이메일, SMS)

### 2.3 기술 스택

#### 백엔드
- **프레임워크:** Next.js API Routes (현재), FastAPI (AI 서비스)
- **AI/ML:** PyTorch, scikit-learn
- **데이터베이스:** PostgreSQL + TimescaleDB (Supabase)
- **캐싱:** Redis (선택사항)

#### AI 모델
- **시계열 분석:** PyTorch (LSTM/GRU)
- **이상 탐지:** scikit-learn (Isolation Forest)
- **특징 엔지니어링:** pandas, numpy

#### 인프라
- **모델 서빙:** FastAPI (별도 서비스) 또는 ONNX Runtime
- **배치 처리:** Python 스크립트 + Cron
- **모니터링:** MLflow (모델 버전 관리)

---

## 3. 데이터 모델 및 파이프라인

### 3.1 입력 데이터 구조

#### 3.1.1 위치 로그 데이터 (LocationLog)

```typescript
interface LocationLog {
  id: string;
  patientId: string;
  deviceId: string;
  latitude: number;        // 위도 (-90 ~ 90)
  longitude: number;       // 경도 (-180 ~ 180)
  altitude?: number;       // 고도 (미터)
  accuracy?: number;       // 정확도 (0 ~ 1000 미터)
  speed?: number;          // 속도 (m/s)
  heading?: number;       // 방향 (도, 0 ~ 360)
  batteryLevel: number;   // 배터리 레벨 (0 ~ 100)
  signalStrength?: number; // 신호 강도 (dBm)
  timestamp: Date;        // 위치 수신 시간
  createdAt: Date;         // 레코드 생성 시간
}
```

#### 3.1.2 시계열 데이터 구조

```python
# Python 데이터 구조
class LocationTimeSeries:
    patient_id: str
    timestamps: List[datetime]
    latitudes: List[float]
    longitudes: List[float]
    speeds: List[float]  # 계산된 속도
    headings: List[float]  # 계산된 방향
    distances: List[float]  # 이전 위치와의 거리
    time_deltas: List[float]  # 시간 간격 (초)
```

### 3.2 데이터 전처리 파이프라인

#### 3.2.1 데이터 수집

```python
def collect_location_data(patient_id: str, time_window: int = 3600) -> pd.DataFrame:
    """
    환자의 최근 위치 데이터 수집 (기본 1시간)
    
    Args:
        patient_id: 환자 ID
        time_window: 시간 윈도우 (초)
    
    Returns:
        DataFrame: 위치 로그 데이터
    """
    # Supabase에서 데이터 조회
    # 시간순 정렬
    # 필수 필드 검증
    pass
```

#### 3.2.2 데이터 정규화

```python
def normalize_location_data(df: pd.DataFrame) -> pd.DataFrame:
    """
    위치 데이터 정규화 및 특징 추출
    
    처리 내용:
    1. 결측치 보정 (최근 5분 평균값)
    2. 속도 계산 (이전 위치와의 거리 / 시간 간격)
    3. 방향 계산 (heading 또는 계산)
    4. 이동 거리 계산 (Haversine 공식)
    5. 시간 간격 계산
    """
    # 결측치 처리
    df = fill_missing_values(df, window=5)  # 5분 윈도우
    
    # 특징 추출
    df['speed'] = calculate_speed(df)
    df['distance'] = calculate_distance(df)
    df['heading'] = calculate_heading(df)
    df['time_delta'] = calculate_time_delta(df)
    
    return df
```

#### 3.2.3 결측치 보정

```python
def fill_missing_values(df: pd.DataFrame, window: int = 5) -> pd.DataFrame:
    """
    결측치 보정: 최근 N분 평균값 사용
    
    Args:
        df: 위치 데이터 DataFrame
        window: 시간 윈도우 (분)
    
    Returns:
        DataFrame: 보정된 데이터
    """
    # 시간 윈도우 내 평균값 계산
    # 선형 보간 적용
    # 마지막 값으로 forward fill
    pass
```

#### 3.2.4 특징 추출

```python
def extract_features(df: pd.DataFrame) -> np.ndarray:
    """
    모델 입력용 특징 벡터 추출
    
    특징:
    - 위도, 경도 (정규화)
    - 속도 (m/s)
    - 방향 (도, 0-360)
    - 이동 거리 (미터)
    - 시간 간격 (초)
    - 배터리 레벨 (0-100)
    - 위치 정확도 (미터)
    
    Returns:
        np.ndarray: 특징 벡터 (shape: [sequence_length, feature_dim])
    """
    features = [
        df['latitude'].values,
        df['longitude'].values,
        df['speed'].fillna(0).values,
        df['heading'].fillna(0).values,
        df['distance'].values,
        df['time_delta'].values,
        df['batteryLevel'].values / 100.0,  # 정규화
        df['accuracy'].fillna(1000).values / 1000.0,  # 정규화
    ]
    return np.column_stack(features)
```

### 3.3 데이터 저장 구조

#### 3.3.1 학습 데이터 저장

```sql
-- 학습 데이터 테이블 (TimescaleDB)
CREATE TABLE location_training_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL,
    sequence_start TIMESTAMPTZ NOT NULL,
    sequence_end TIMESTAMPTZ NOT NULL,
    features JSONB NOT NULL,  -- 특징 벡터 배열
    label VARCHAR(50),  -- 'normal', 'wandering', 'missing'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 하이퍼테이블로 변환 (TimescaleDB)
SELECT create_hypertable('location_training_data', 'sequence_start');
```

#### 3.3.2 예측 결과 저장

```sql
-- 예측 결과 테이블
CREATE TABLE ai_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL,
    location_log_id UUID NOT NULL,
    risk_score FLOAT NOT NULL,  -- 위험 점수 (0.0 ~ 1.0)
    is_anomaly BOOLEAN NOT NULL,
    model_version VARCHAR(50) NOT NULL,
    prediction_time TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_ai_predictions_patient_time 
ON ai_predictions(patient_id, prediction_time DESC);
```

---

## 4. AI 모델 설계

### 4.1 LSTM/GRU 기반 시계열 분석 모델

#### 4.1.1 모델 아키텍처

```python
import torch
import torch.nn as nn

class LocationPatternLSTM(nn.Module):
    """
    환자 이동 패턴 학습을 위한 LSTM 모델
    
    입력:
    - 시계열 특징 벡터 (sequence_length, feature_dim)
    - 기본: 60개 타임스텝 (5초 간격 = 5분)
    - 특징 차원: 8개 (위도, 경도, 속도, 방향, 거리, 시간, 배터리, 정확도)
    
    출력:
    - 다음 위치 예측 (latitude, longitude)
    - 패턴 분류 (정상/비정상 확률)
    """
    
    def __init__(
        self,
        input_dim: int = 8,
        hidden_dim: int = 128,
        num_layers: int = 2,
        dropout: float = 0.2,
        output_dim: int = 2  # 위도, 경도
    ):
        super().__init__()
        
        # LSTM 레이어
        self.lstm = nn.LSTM(
            input_size=input_dim,
            hidden_size=hidden_dim,
            num_layers=num_layers,
            dropout=dropout if num_layers > 1 else 0,
            batch_first=True
        )
        
        # 위치 예측 헤드
        self.location_head = nn.Sequential(
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, output_dim)  # 위도, 경도
        )
        
        # 패턴 분류 헤드
        self.pattern_head = nn.Sequential(
            nn.Linear(hidden_dim, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, 2),  # 정상/비정상
            nn.Softmax(dim=-1)
        )
    
    def forward(self, x: torch.Tensor) -> tuple:
        """
        Args:
            x: 입력 텐서 (batch_size, sequence_length, input_dim)
        
        Returns:
            location_pred: 다음 위치 예측 (batch_size, 2)
            pattern_prob: 패턴 분류 확률 (batch_size, 2)
        """
        # LSTM 통과
        lstm_out, (h_n, c_n) = self.lstm(x)
        
        # 마지막 타임스텝의 hidden state 사용
        last_hidden = lstm_out[:, -1, :]
        
        # 위치 예측
        location_pred = self.location_head(last_hidden)
        
        # 패턴 분류
        pattern_prob = self.pattern_head(last_hidden)
        
        return location_pred, pattern_prob
```

#### 4.1.2 학습 전략

```python
class TrainingConfig:
    """모델 학습 설정"""
    
    # 데이터 설정
    sequence_length: int = 60  # 5분 (5초 간격)
    feature_dim: int = 8
    train_split: float = 0.8
    val_split: float = 0.1
    test_split: float = 0.1
    
    # 모델 설정
    hidden_dim: int = 128
    num_layers: int = 2
    dropout: float = 0.2
    learning_rate: float = 0.001
    batch_size: int = 32
    num_epochs: int = 100
    
    # 손실 함수
    location_loss_weight: float = 0.7  # 위치 예측 손실 가중치
    pattern_loss_weight: float = 0.3   # 패턴 분류 손실 가중치
    
    # 조기 종료
    early_stopping_patience: int = 10
    min_delta: float = 0.001
```

#### 4.1.3 손실 함수

```python
def combined_loss(
    location_pred: torch.Tensor,
    location_true: torch.Tensor,
    pattern_pred: torch.Tensor,
    pattern_true: torch.Tensor,
    location_weight: float = 0.7,
    pattern_weight: float = 0.3
) -> torch.Tensor:
    """
    복합 손실 함수
    
    - 위치 예측: MSE Loss
    - 패턴 분류: Cross Entropy Loss
    """
    # 위치 예측 손실 (MSE)
    location_loss = nn.MSELoss()(location_pred, location_true)
    
    # 패턴 분류 손실 (Cross Entropy)
    pattern_loss = nn.CrossEntropyLoss()(pattern_pred, pattern_true)
    
    # 가중 합산
    total_loss = location_weight * location_loss + pattern_weight * pattern_loss
    
    return total_loss, location_loss, pattern_loss
```

### 4.2 Isolation Forest 기반 이상 탐지

#### 4.2.1 모델 설계

```python
from sklearn.ensemble import IsolationForest
import numpy as np

class WanderingAnomalyDetector:
    """
    Isolation Forest 기반 이상 탐지 모델
    
    특징:
    - 이동 속도 이상
    - 이동 거리 이상
    - 방향 변화 이상
    - 시간대별 패턴 이상
    """
    
    def __init__(
        self,
        contamination: float = 0.1,  # 이상치 비율 추정
        n_estimators: int = 100,
        max_samples: int = 256,
        random_state: int = 42
    ):
        self.model = IsolationForest(
            contamination=contamination,
            n_estimators=n_estimators,
            max_samples=max_samples,
            random_state=random_state
        )
        self.is_fitted = False
    
    def extract_anomaly_features(self, df: pd.DataFrame) -> np.ndarray:
        """
        이상 탐지용 특징 추출
        
        특징:
        1. 이동 속도 (m/s)
        2. 이동 거리 (m)
        3. 방향 변화율 (deg/s)
        4. 시간대 (hour of day, 0-23)
        5. 요일 (day of week, 0-6)
        6. 평균 속도 대비 현재 속도 비율
        7. 평균 거리 대비 현재 거리 비율
        """
        features = []
        
        # 기본 특징
        features.append(df['speed'].fillna(0).values)
        features.append(df['distance'].values)
        
        # 방향 변화율
        heading_diff = np.abs(np.diff(df['heading'].fillna(0).values, prepend=0))
        features.append(heading_diff)
        
        # 시간 특징
        df['hour'] = pd.to_datetime(df['timestamp']).dt.hour
        df['day_of_week'] = pd.to_datetime(df['timestamp']).dt.dayofweek
        features.append(df['hour'].values / 23.0)  # 정규화
        features.append(df['day_of_week'].values / 6.0)  # 정규화
        
        # 통계적 특징
        mean_speed = df['speed'].mean()
        mean_distance = df['distance'].mean()
        features.append((df['speed'].fillna(0) / (mean_speed + 1e-6)).values)
        features.append((df['distance'] / (mean_distance + 1e-6)).values)
        
        return np.column_stack(features)
    
    def fit(self, normal_data: pd.DataFrame):
        """정상 데이터로 모델 학습"""
        features = self.extract_anomaly_features(normal_data)
        self.model.fit(features)
        self.is_fitted = True
    
    def predict(self, data: pd.DataFrame) -> tuple:
        """
        이상 탐지 예측
        
        Returns:
            is_anomaly: 이상 여부 (True/False)
            anomaly_score: 이상 점수 (-1 ~ 1, 낮을수록 이상)
        """
        if not self.is_fitted:
            raise ValueError("Model must be fitted before prediction")
        
        features = self.extract_anomaly_features(data)
        predictions = self.model.predict(features)  # -1: 이상, 1: 정상
        scores = self.model.score_samples(features)  # 이상 점수
        
        is_anomaly = predictions == -1
        anomaly_score = -scores  # 낮을수록 이상 (0 ~ 1로 변환)
        
        return is_anomaly, anomaly_score
```

### 4.3 위험 점수 계산

#### 4.3.1 통합 위험 점수

```python
def calculate_risk_score(
    lstm_prediction: dict,
    isolation_forest_result: dict,
    weights: dict = {
        'lstm_pattern': 0.4,
        'lstm_location_error': 0.3,
        'isolation_forest': 0.3
    }
) -> float:
    """
    통합 위험 점수 계산 (0.0 ~ 1.0)
    
    Args:
        lstm_prediction: LSTM 모델 예측 결과
            - pattern_prob: 패턴 분류 확률 (정상/비정상)
            - location_error: 위치 예측 오차
        isolation_forest_result: Isolation Forest 결과
            - anomaly_score: 이상 점수
        weights: 각 모델의 가중치
    
    Returns:
        risk_score: 위험 점수 (0.0 ~ 1.0)
    """
    # LSTM 패턴 분류 점수 (비정상 확률)
    lstm_anomaly_prob = lstm_prediction['pattern_prob'][1]  # 비정상 확률
    
    # LSTM 위치 예측 오차 (정규화)
    location_error = lstm_prediction['location_error']
    max_error = 1000.0  # 최대 허용 오차 (미터)
    normalized_error = min(location_error / max_error, 1.0)
    
    # Isolation Forest 이상 점수 (정규화)
    isolation_score = isolation_forest_result['anomaly_score']
    
    # 가중 합산
    risk_score = (
        weights['lstm_pattern'] * lstm_anomaly_prob +
        weights['lstm_location_error'] * normalized_error +
        weights['isolation_forest'] * isolation_score
    )
    
    # 0.0 ~ 1.0 범위로 클리핑
    risk_score = max(0.0, min(1.0, risk_score))
    
    return risk_score
```

#### 4.3.2 위험 등급 분류

```python
def classify_risk_level(risk_score: float) -> dict:
    """
    위험 점수를 등급으로 분류
    
    Returns:
        {
            'level': 'low' | 'medium' | 'high' | 'critical',
            'threshold': float,
            'action': str
        }
    """
    if risk_score >= 0.8:
        return {
            'level': 'critical',
            'threshold': 0.8,
            'action': '즉시 알림 및 긴급 조치'
        }
    elif risk_score >= 0.6:
        return {
            'level': 'high',
            'threshold': 0.6,
            'action': '보호자에게 즉시 알림'
        }
    elif risk_score >= 0.4:
        return {
            'level': 'medium',
            'threshold': 0.4,
            'action': '주의 깊은 모니터링'
        }
    else:
        return {
            'level': 'low',
            'threshold': 0.0,
            'action': '정상 모니터링'
        }
```

---

## 5. API 설계

### 5.1 실시간 예측 API

#### 5.1.1 엔드포인트: `POST /api/ai/predict`

**요청:**

```json
{
  "patientId": "patient-uuid",
  "locationLogId": "location-log-uuid",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-11-15T10:30:00Z"
  },
  "includeHistory": true  // 최근 위치 이력 포함 여부
}
```

**응답:**

```json
{
  "success": true,
  "prediction": {
    "riskScore": 0.65,
    "riskLevel": "high",
    "isAnomaly": true,
    "details": {
      "lstm": {
        "patternProb": {
          "normal": 0.35,
          "anomaly": 0.65
        },
        "locationError": 125.5,
        "nextLocationPrediction": {
          "latitude": 37.5670,
          "longitude": 126.9785
        }
      },
      "isolationForest": {
        "anomalyScore": 0.72,
        "isAnomaly": true
      }
    },
    "recommendation": {
      "action": "보호자에게 즉시 알림",
      "message": "비정상적인 이동 패턴이 감지되었습니다."
    },
    "timestamp": "2025-11-15T10:30:00Z"
  }
}
```

#### 5.1.2 구현 예시

```typescript
// src/app/api/ai/predict/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { findLocationLogsByPatientId } from '@/lib/location/db';
import { predictRiskScore } from '@/lib/ai/predictor';

export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    // 요청 본문 파싱
    const body = await request.json();
    const { patientId, locationLogId, location, includeHistory } = body;

    // 최근 위치 이력 조회 (시계열 분석용)
    const history = includeHistory
      ? await findLocationLogsByPatientId(patientId, 60) // 최근 60개
      : [];

    // AI 예측 수행
    const prediction = await predictRiskScore({
      patientId,
      currentLocation: location,
      history,
    });

    return NextResponse.json(
      {
        success: true,
        prediction,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[AI Predict API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : '예측 실패',
      },
      { status: 500 }
    );
  }
}
```

### 5.2 배치 예측 API

#### 5.2.1 엔드포인트: `POST /api/ai/predict/batch`

**요청:**

```json
{
  "patientIds": ["patient-uuid-1", "patient-uuid-2"],
  "timeWindow": 3600  // 초 단위 (1시간)
}
```

**응답:**

```json
{
  "success": true,
  "predictions": [
    {
      "patientId": "patient-uuid-1",
      "riskScore": 0.45,
      "riskLevel": "medium",
      "timestamp": "2025-11-15T10:30:00Z"
    },
    {
      "patientId": "patient-uuid-2",
      "riskScore": 0.25,
      "riskLevel": "low",
      "timestamp": "2025-11-15T10:30:00Z"
    }
  ]
}
```

### 5.3 모델 정보 API

#### 5.3.1 엔드포인트: `GET /api/ai/models`

**응답:**

```json
{
  "models": [
    {
      "name": "location-pattern-lstm",
      "version": "1.0.0",
      "type": "LSTM",
      "status": "active",
      "performance": {
        "accuracy": 0.94,
        "precision": 0.92,
        "recall": 0.95,
        "f1Score": 0.93,
        "falsePositiveRate": 0.08
      },
      "trainedAt": "2025-11-10T00:00:00Z",
      "lastUpdated": "2025-11-15T00:00:00Z"
    },
    {
      "name": "wandering-anomaly-detector",
      "version": "1.0.0",
      "type": "IsolationForest",
      "status": "active",
      "performance": {
        "accuracy": 0.91,
        "precision": 0.89,
        "recall": 0.93,
        "f1Score": 0.91,
        "falsePositiveRate": 0.09
      },
      "trainedAt": "2025-11-10T00:00:00Z",
      "lastUpdated": "2025-11-15T00:00:00Z"
    }
  ]
}
```

---

## 6. 성능 요구사항

### 6.1 모델 성능 지표

| 지표 | 목표치 | 측정 방법 |
|------|--------|----------|
| **정확도 (Accuracy)** | ≥ 93% | (TP + TN) / (TP + TN + FP + FN) |
| **정밀도 (Precision)** | ≥ 90% | TP / (TP + FP) |
| **재현율 (Recall)** | ≥ 95% | TP / (TP + FN) |
| **F1 Score** | ≥ 0.93 | 2 × (Precision × Recall) / (Precision + Recall) |
| **False Positive Rate** | ≤ 10% | FP / (FP + TN) |
| **False Negative Rate** | ≤ 5% | FN / (FN + TP) |

### 6.2 시스템 성능 요구사항

| 항목 | 요구사항 | 측정 방법 |
|------|----------|----------|
| **예측 응답 시간** | ≤ 1.5초 | API 요청부터 응답까지 |
| **배치 처리 시간** | ≤ 5분 | 100명 환자 예측 처리 |
| **동시 처리 능력** | ≥ 100 req/s | 동시 API 요청 처리 |
| **모델 로딩 시간** | ≤ 2초 | 모델 파일 로드 시간 |
| **데이터 처리량** | ≥ 1000 logs/s | 위치 로그 처리 속도 |

### 6.3 데이터 품질 요구사항

- **데이터 누락 허용:** 최대 10% (5분 윈도우 기준)
- **데이터 보정:** 최근 5분 평균값 사용
- **최소 학습 데이터:** 환자당 최소 7일 이상의 위치 데이터
- **데이터 업데이트 주기:** 실시간 (5초 간격)

---

## 7. 구현 계획

### 7.1 Phase 1: 개발 환경 구축 (1주)

#### 작업 항목
- [ ] Python 환경 설정 (Python 3.10+)
- [ ] PyTorch 설치 및 설정
- [ ] scikit-learn 설치
- [ ] 개발 환경 Docker 컨테이너 구성
- [ ] 데이터베이스 연결 설정 (Supabase)
- [ ] MLflow 설정 (모델 버전 관리)

#### 산출물
- 개발 환경 설정 가이드
- Docker Compose 파일
- 의존성 관리 파일 (`requirements.txt`)

### 7.2 Phase 2: 데이터 파이프라인 구축 (2주)

#### 작업 항목
- [ ] 데이터 수집 모듈 구현
- [ ] 데이터 전처리 파이프라인 구현
  - 결측치 보정
  - 특징 추출
  - 데이터 정규화
- [ ] 학습 데이터 생성 스크립트
- [ ] 데이터 검증 및 품질 체크

#### 산출물
- 데이터 전처리 모듈 (`src/lib/ai/preprocessing.py`)
- 학습 데이터 생성 스크립트
- 데이터 품질 리포트

### 7.3 Phase 3: LSTM/GRU 모델 개발 (3-4주)

#### 작업 항목
- [ ] 모델 아키텍처 설계 및 구현
- [ ] 학습 데이터 준비
- [ ] 모델 학습 파이프라인 구현
- [ ] 하이퍼파라미터 튜닝
- [ ] 모델 평가 및 검증
- [ ] 모델 저장 및 버전 관리

#### 산출물
- LSTM/GRU 모델 코드 (`src/lib/ai/models/lstm_model.py`)
- 학습된 모델 파일 (`.pth`)
- 모델 성능 리포트

### 7.4 Phase 4: Isolation Forest 모델 개발 (2주)

#### 작업 항목
- [ ] 이상 탐지 특징 추출 구현
- [ ] Isolation Forest 모델 학습
- [ ] 모델 평가 및 검증
- [ ] 임계값 최적화

#### 산출물
- Isolation Forest 모델 코드 (`src/lib/ai/models/isolation_forest.py`)
- 학습된 모델 파일 (`.pkl`)
- 이상 탐지 성능 리포트

### 7.5 Phase 5: 통합 및 API 구현 (2주)

#### 작업 항목
- [ ] 위험 점수 계산 로직 구현
- [ ] 예측 API 엔드포인트 구현
- [ ] 배치 예측 API 구현
- [ ] 모델 관리 API 구현
- [ ] 에러 처리 및 로깅

#### 산출물
- 예측 API (`src/app/api/ai/predict/route.ts`)
- 배치 예측 API (`src/app/api/ai/predict/batch/route.ts`)
- 모델 관리 API (`src/app/api/ai/models/route.ts`)
- 예측 서비스 모듈 (`src/lib/ai/predictor.ts`)

### 7.6 Phase 6: 알림 시스템 연동 (1주)

#### 작업 항목
- [ ] 위험 점수 기반 알림 트리거 구현
- [ ] 알림 서비스 연동
- [ ] 알림 메시지 템플릿 작성

#### 산출물
- 알림 트리거 서비스 (`src/lib/ai/notification.ts`)
- 알림 메시지 템플릿

### 7.7 Phase 7: 테스트 및 최적화 (2주)

#### 작업 항목
- [ ] 단위 테스트 작성
- [ ] 통합 테스트 작성
- [ ] 성능 테스트 및 최적화
- [ ] 모델 재학습 파이프라인 구축

#### 산출물
- 테스트 스위트
- 성능 최적화 리포트
- 모델 재학습 스크립트

---

## 8. 테스트 계획

### 8.1 단위 테스트

#### 8.1.1 데이터 전처리 테스트

```python
def test_fill_missing_values():
    """결측치 보정 테스트"""
    # 테스트 데이터 생성
    # 결측치 보정 실행
    # 결과 검증
    pass

def test_feature_extraction():
    """특징 추출 테스트"""
    # 입력 데이터 준비
    # 특징 추출 실행
    # 특징 벡터 검증
    pass
```

#### 8.1.2 모델 테스트

```python
def test_lstm_model_forward():
    """LSTM 모델 forward pass 테스트"""
    # 모델 초기화
    # 더미 입력 생성
    # forward pass 실행
    # 출력 형태 검증
    pass

def test_isolation_forest_predict():
    """Isolation Forest 예측 테스트"""
    # 모델 학습
    # 테스트 데이터 예측
    # 결과 검증
    pass
```

### 8.2 통합 테스트

#### 8.2.1 예측 파이프라인 테스트

```python
def test_end_to_end_prediction():
    """전체 예측 파이프라인 테스트"""
    # 위치 데이터 준비
    # 데이터 전처리
    # 모델 예측
    # 위험 점수 계산
    # 결과 검증
    pass
```

#### 8.2.2 API 테스트

```typescript
// 테스트 예시
describe('POST /api/ai/predict', () => {
  it('should return risk score for valid location data', async () => {
    const response = await fetch('/api/ai/predict', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        patientId: 'test-patient-id',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          timestamp: new Date().toISOString(),
        },
      }),
    });

    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.prediction.riskScore).toBeGreaterThanOrEqual(0);
    expect(data.prediction.riskScore).toBeLessThanOrEqual(1);
  });
});
```

### 8.3 모델 성능 테스트

#### 8.3.1 정확도 테스트

```python
def test_model_accuracy():
    """모델 정확도 검증"""
    # 테스트 데이터셋 로드
    # 예측 수행
    # 정확도 계산
    # 목표치(93%) 이상인지 확인
    assert accuracy >= 0.93
```

#### 8.3.2 False Positive Rate 테스트

```python
def test_false_positive_rate():
    """False Positive Rate 검증"""
    # 정상 데이터로 테스트
    # 예측 수행
    # False Positive Rate 계산
    # 목표치(10%) 이하인지 확인
    assert false_positive_rate <= 0.10
```

### 8.4 성능 테스트

#### 8.4.1 응답 시간 테스트

```python
def test_prediction_latency():
    """예측 응답 시간 테스트"""
    import time
    
    start_time = time.time()
    prediction = predict_risk_score(test_data)
    elapsed_time = time.time() - start_time
    
    # 목표: 1.5초 이하
    assert elapsed_time <= 1.5
```

#### 8.4.2 동시 처리 테스트

```python
def test_concurrent_requests():
    """동시 요청 처리 테스트"""
    import concurrent.futures
    
    # 100개의 동시 요청 생성
    with concurrent.futures.ThreadPoolExecutor(max_workers=100) as executor:
        futures = [
            executor.submit(predict_risk_score, data)
            for data in test_data_list
        ]
        results = [f.result() for f in futures]
    
    # 모든 요청이 성공했는지 확인
    assert all(r.success for r in results)
```

---

## 9. 배포 및 운영

### 9.1 모델 배포 전략

#### 9.1.1 모델 서빙 옵션

**옵션 1: FastAPI 별도 서비스 (권장)**
- 독립적인 Python 서비스
- 모델 로딩 및 예측 전담
- Next.js API에서 HTTP 호출

**옵션 2: ONNX Runtime (경량화)**
- 모델을 ONNX 형식으로 변환
- Node.js에서 직접 실행 가능
- 더 빠른 응답 시간

**옵션 3: 클라우드 ML 서비스**
- AWS SageMaker
- Google Cloud AI Platform
- Azure Machine Learning

#### 9.1.2 모델 버전 관리

```python
# MLflow를 사용한 모델 버전 관리
import mlflow
import mlflow.pytorch

# 모델 학습 후 저장
mlflow.pytorch.log_model(
    model,
    "location-pattern-lstm",
    registered_model_name="LocationPatternLSTM"
)

# 프로덕션 모델 로드
model = mlflow.pytorch.load_model(
    "models:/LocationPatternLSTM/Production"
)
```

### 9.2 모니터링 및 로깅

#### 9.2.1 모델 성능 모니터링

```python
# 예측 결과 로깅
def log_prediction_result(
    patient_id: str,
    prediction: dict,
    actual_outcome: str = None
):
    """예측 결과 로깅 및 모니터링"""
    log_data = {
        'patient_id': patient_id,
        'risk_score': prediction['riskScore'],
        'risk_level': prediction['riskLevel'],
        'is_anomaly': prediction['isAnomaly'],
        'timestamp': datetime.now().isoformat(),
        'actual_outcome': actual_outcome,  # 나중에 업데이트
    }
    
    # 데이터베이스에 저장
    # 모니터링 대시보드에 전송
    pass
```

#### 9.2.2 모델 드리프트 감지

```python
def detect_model_drift():
    """모델 성능 저하 감지"""
    # 최근 예측 결과 분석
    # 기준 성능과 비교
    # 성능 저하 감지 시 알림
    pass
```

### 9.3 모델 재학습

#### 9.3.1 재학습 트리거

- **주기적 재학습:** 매주 일요일 자동 실행
- **성능 기반 재학습:** 모델 성능이 임계값 이하로 떨어질 때
- **데이터 기반 재학습:** 새로운 학습 데이터가 충분히 축적되었을 때

#### 9.3.2 재학습 파이프라인

```python
def retrain_model_pipeline():
    """모델 재학습 파이프라인"""
    # 1. 최신 학습 데이터 수집
    training_data = collect_training_data(days=30)
    
    # 2. 데이터 전처리
    processed_data = preprocess_data(training_data)
    
    # 3. 모델 학습
    new_model = train_model(processed_data)
    
    # 4. 모델 평가
    performance = evaluate_model(new_model, test_data)
    
    # 5. 성능 검증
    if performance['accuracy'] >= 0.93:
        # 6. 모델 배포
        deploy_model(new_model)
    else:
        # 성능 부족 시 알림
        notify_model_performance_issue(performance)
```

### 9.4 운영 체크리스트

#### 배포 전 확인사항
- [ ] 모델 성능 지표 목표치 달성 확인
- [ ] API 응답 시간 요구사항 충족 확인
- [ ] 에러 처리 및 로깅 구현 확인
- [ ] 모니터링 대시보드 설정 확인
- [ ] 백업 및 복구 계획 수립

#### 배포 후 모니터링
- [ ] 예측 API 응답 시간 모니터링
- [ ] 모델 예측 정확도 추적
- [ ] False Positive Rate 모니터링
- [ ] 시스템 리소스 사용량 모니터링
- [ ] 사용자 피드백 수집 및 분석

---

## 10. 참고 자료

### 10.1 관련 문서
- [작업 계획서](./task.md)
- [기능 요구사항 명세서](./FRS.md)
- [위치 데이터 수집 시스템](./ss_smarttag.md)

### 10.2 기술 문서
- [PyTorch 공식 문서](https://pytorch.org/docs/stable/index.html)
- [scikit-learn Isolation Forest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html)
- [TimescaleDB 문서](https://docs.timescale.com/)

### 10.3 연구 논문
- LSTM 기반 시계열 이상 탐지
- Isolation Forest 알고리즘
- 실시간 위치 추적 시스템 설계

---

## 11. 부록

### 11.1 용어 정의

- **배회 패턴 (Wandering Pattern):** 치매 환자의 비정상적이고 반복적인 이동 패턴
- **위험 점수 (Risk Score):** 실종 위험을 나타내는 0.0 ~ 1.0 사이의 점수
- **이상 탐지 (Anomaly Detection):** 정상 패턴에서 벗어난 데이터 포인트 식별
- **시계열 분석 (Time Series Analysis):** 시간에 따른 데이터 변화 패턴 분석

### 11.2 수식 참고

#### Haversine 공식 (거리 계산)

```
a = sin²(Δφ/2) + cos(φ1) × cos(φ2) × sin²(Δλ/2)
c = 2 × atan2(√a, √(1−a))
d = R × c

여기서:
- φ1, φ2: 두 지점의 위도 (라디안)
- Δφ: 위도 차이
- Δλ: 경도 차이
- R: 지구 반지름 (약 6,371km)
- d: 두 지점 간 거리 (km)
```

#### LSTM 셀 계산

```
f_t = σ(W_f · [h_{t-1}, x_t] + b_f)  # Forget gate
i_t = σ(W_i · [h_{t-1}, x_t] + b_i)  # Input gate
C̃_t = tanh(W_C · [h_{t-1}, x_t] + b_C)  # Candidate values
C_t = f_t * C_{t-1} + i_t * C̃_t  # Cell state
o_t = σ(W_o · [h_{t-1}, x_t] + b_o)  # Output gate
h_t = o_t * tanh(C_t)  # Hidden state
```

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀

