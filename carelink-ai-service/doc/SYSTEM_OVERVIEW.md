# CareLink AI Service - 시스템 개요 및 상세 설명

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [아키텍처](#2-아키텍처)
3. [핵심 컴포넌트](#3-핵심-컴포넌트)
4. [데이터 흐름](#4-데이터-흐름)
5. [AI 모델 상세](#5-ai-모델-상세)
6. [성능 및 확장성](#6-성능-및-확장성)
7. [보안 및 개인정보 보호](#7-보안-및-개인정보-보호)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink AI Service는 치매 환자의 위치 데이터를 실시간으로 분석하여 비정상적인 배회 패턴을 감지하고 실종 위험을 예측하는 AI 기반 마이크로서비스입니다.

### 1.2 핵심 기능

1. **실시간 위험 점수 계산**
   - 위치 데이터 수신 시 즉시 위험 점수 계산
   - 목표 응답 시간: ≤ 1.5초

2. **LSTM/GRU 기반 패턴 분석**
   - 환자의 정상 이동 패턴 학습
   - 다음 위치 예측
   - 패턴 분류 (정상/비정상)

3. **Isolation Forest 이상 탐지**
   - 비정상적인 배회 패턴 감지
   - 이상 점수 계산

4. **이벤트 기반 통신**
   - Redis Pub/Sub을 통한 비동기 이벤트 처리
   - 실시간 예측 결과 발행

### 1.3 기술 스택

| 카테고리 | 기술 |
|---------|------|
| **프레임워크** | FastAPI (Python 3.10+) |
| **AI/ML** | PyTorch, scikit-learn |
| **데이터 처리** | pandas, numpy |
| **이벤트 버스** | Redis Pub/Sub |
| **데이터베이스** | PostgreSQL (Supabase) - 읽기 전용 |
| **로깅** | structlog |
| **테스트** | pytest, pytest-asyncio |

---

## 2. 아키텍처

### 2.1 전체 아키텍처

```
┌─────────────────────────────────────────┐
│      CareLink 메인 플랫폼                │
│      (Next.js - 포트 3000)               │
│                                         │
│  [위치 데이터 수신]                      │
│      ↓                                  │
│  [Supabase 저장]                        │
│      ↓                                  │
│  [이벤트 발행]                           │
│      location.received                  │
└──────────────┬──────────────────────────┘
               │
               │ Redis Pub/Sub
               │
┌──────────────▼──────────────────────────┐
│      CareLink AI Service                │
│      (FastAPI - 포트 8000)               │
│                                         │
│  [이벤트 구독]                           │
│      location.received                  │
│      ↓                                  │
│  [데이터 전처리]                         │
│      ↓                                  │
│  [AI 예측]                              │
│      ├─ LSTM 모델                       │
│      └─ Isolation Forest                │
│      ↓                                  │
│  [위험 점수 계산]                        │
│      ↓                                  │
│  [이벤트 발행]                           │
│      ai.prediction                     │
└──────────────┬──────────────────────────┘
               │
               │ Redis Pub/Sub
               │
┌──────────────▼──────────────────────────┐
│      구독 서비스들                        │
│      - Geo-fencing 서비스               │
│      - 긴급 신고 서비스                  │
│      - 메인 플랫폼 (대시보드)            │
└─────────────────────────────────────────┘
```

---

### 2.2 컴포넌트 구조

```
carelink-ai-service/
├── app/
│   ├── main.py                    # FastAPI 애플리케이션
│   ├── config.py                  # 설정 관리
│   ├── api/
│   │   └── v1/
│   │       ├── predict.py         # 예측 API
│   │       └── models.py          # 모델 정보 API
│   ├── models/
│   │   ├── lstm_model.py          # LSTM 모델
│   │   └── isolation_forest.py   # Isolation Forest 모델
│   └── services/
│       ├── prediction.py         # 예측 서비스
│       ├── preprocessing.py       # 데이터 전처리
│       └── event_subscriber.py    # 이벤트 구독자
├── models/                        # 학습된 모델 파일
├── tests/                         # 테스트 코드
└── scripts/                       # 유틸리티 스크립트
```

---

## 3. 핵심 컴포넌트

### 3.1 예측 서비스 (PredictionService)

**역할:** 전체 예측 파이프라인을 조율하는 핵심 서비스

**주요 메서드:**

```python
async def predict(
    patient_id: str,
    location: Dict,
    include_history: bool = True,
) -> Dict:
    """
    위험 점수 예측
    
    프로세스:
    1. 최근 위치 이력 조회 (필요한 경우)
    2. 데이터 전처리
    3. LSTM 모델 예측
    4. Isolation Forest 예측
    5. 위험 점수 계산
    6. 위험 등급 분류
    7. 권장 조치 생성
    """
```

**의존성:**
- `PreprocessingService`: 데이터 전처리
- `LSTMPredictor`: LSTM 모델 예측
- `IsolationForestPredictor`: Isolation Forest 예측

---

### 3.2 전처리 서비스 (PreprocessingService)

**역할:** 위치 데이터를 AI 모델 입력 형식으로 변환

**주요 단계:**

1. **DataFrame 생성**
   - 위치 데이터와 이력을 pandas DataFrame으로 변환

2. **결측치 보정**
   - 최근 5분 윈도우 평균값 사용
   - Forward/Backward fill

3. **특징 추출**
   - 속도 계산 (거리 / 시간)
   - 이동 거리 계산 (Haversine 공식)
   - 방향 계산
   - 시간 간격 계산

4. **특징 벡터 생성**
   - 8차원 특징 벡터 생성
   - 정규화 (0 ~ 1 범위)
   - 시퀀스 길이 맞추기 (패딩/자르기)

**출력:**
- 특징 벡터: `[sequence_length, feature_dim]` 형태의 NumPy 배열
- 예: `[60, 8]` (60개 타임스텝, 8개 특징)

---

### 3.3 LSTM 모델 (LSTMPredictor)

**역할:** 시계열 패턴 분석 및 위치 예측

**모델 구조:**

```
Input: [batch_size, 60, 8]
    ↓
LSTM (2 layers, hidden_dim=128, dropout=0.2)
    ↓
Last Hidden State [batch_size, 128]
    ├─ Location Head → [위도, 경도] 예측
    └─ Pattern Head → [정상, 비정상] 확률 (Softmax)
```

**출력:**
- `patternProb`: 정상/비정상 패턴 확률
- `locationError`: 위치 예측 오차 (미터)
- `nextLocationPrediction`: 다음 위치 예측

---

### 3.4 Isolation Forest 모델 (IsolationForestPredictor)

**역할:** 이상 패턴 감지

**모델 구조:**

```
Input: 특징 벡터 [n_samples, 8]
    ↓
Isolation Forest (100 trees, contamination=0.1)
    ↓
Output:
    - anomalyScore: 이상 점수 (0.0 ~ 1.0)
    - isAnomaly: 이상 여부 (True/False)
```

**특징:**
- 비지도 학습 (라벨 불필요)
- 이상 데이터 비율: 10% (contamination=0.1)
- 트리 개수: 100개

---

### 3.5 이벤트 구독자 (EventSubscriber)

**역할:** Redis Pub/Sub을 통한 이벤트 처리

**구독 이벤트:**
- `location.received`: 위치 데이터 수신 이벤트

**발행 이벤트:**
- `ai.prediction`: AI 예측 결과 이벤트

**처리 흐름:**
1. `location.received` 이벤트 수신
2. 위치 데이터 추출
3. AI 예측 수행
4. 예측 결과 이벤트 발행

---

## 4. 데이터 흐름

### 4.1 실시간 예측 흐름

```
[위치 데이터 수신]
    ↓
[이벤트 발행: location.received]
    ↓
[이벤트 구독자 수신]
    ↓
[최근 위치 이력 조회] (Supabase)
    ↓
[데이터 전처리]
    ├─ DataFrame 생성
    ├─ 결측치 보정
    ├─ 특징 추출
    └─ 특징 벡터 생성
    ↓
[LSTM 예측]
    ├─ 패턴 분류
    └─ 위치 예측
    ↓
[Isolation Forest 예측]
    └─ 이상 점수 계산
    ↓
[위험 점수 계산]
    ├─ LSTM 결과 (40%)
    ├─ 위치 오차 (30%)
    └─ Isolation Forest (30%)
    ↓
[위험 등급 분류]
    ↓
[권장 조치 생성]
    ↓
[이벤트 발행: ai.prediction]
    ↓
[구독 서비스 처리]
    ├─ Geo-fencing 서비스
    ├─ 긴급 신고 서비스
    └─ 메인 플랫폼
```

---

### 4.2 API 요청 흐름

```
[HTTP 요청: POST /api/v1/predict]
    ↓
[요청 데이터 검증]
    ↓
[예측 서비스 호출]
    ↓
[데이터 전처리]
    ↓
[AI 모델 예측]
    ↓
[위험 점수 계산]
    ↓
[응답 생성]
    ↓
[HTTP 응답 반환]
```

---

## 5. AI 모델 상세

### 5.1 LSTM 모델

#### 5.1.1 모델 아키텍처

**LocationPatternLSTM 클래스:**

```python
class LocationPatternLSTM(nn.Module):
    def __init__(
        self,
        input_dim: int = 8,      # 입력 특징 차원
        hidden_dim: int = 128,    # LSTM 은닉층 크기
        num_layers: int = 2,      # LSTM 레이어 수
        dropout: float = 0.2,    # 드롭아웃 비율
        output_dim: int = 2,      # 출력 차원 (위도/경도)
    ):
        # LSTM 레이어
        self.lstm = nn.LSTM(...)
        
        # 위치 예측 헤드
        self.location_head = nn.Sequential(...)
        
        # 패턴 분류 헤드
        self.pattern_head = nn.Sequential(...)
```

**Forward Pass:**

```python
def forward(self, x):
    # x: [batch_size, sequence_length, input_dim]
    lstm_out, (h_n, c_n) = self.lstm(x)
    last_hidden = lstm_out[:, -1, :]  # 마지막 타임스텝
    
    location_pred = self.location_head(last_hidden)
    pattern_prob = self.pattern_head(last_hidden)
    
    return location_pred, pattern_prob
```

---

#### 5.1.2 학습 데이터

**입력 형식:**
- 시퀀스 길이: 60 (5분간의 데이터, 5초 간격)
- 특징 차원: 8
- 형태: `[batch_size, 60, 8]`

**출력 형식:**
- 위치 예측: `[batch_size, 2]` (위도, 경도)
- 패턴 확률: `[batch_size, 2]` (정상, 비정상)

---

#### 5.1.3 예측 결과 해석

**패턴 확률:**
- `patternProb[0]`: 정상 패턴 확률 (0.0 ~ 1.0)
- `patternProb[1]`: 비정상 패턴 확률 (0.0 ~ 1.0)
- 합계: 1.0 (Softmax 적용)

**위치 오차:**
- 실제 위치와 예측 위치 간의 Haversine 거리 (미터)
- 작을수록 정확한 예측

---

### 5.2 Isolation Forest 모델

#### 5.2.1 모델 구조

**하이퍼파라미터:**

| 파라미터 | 값 | 설명 |
|----------|-----|------|
| `contamination` | 0.1 | 이상 데이터 비율 (10%) |
| `n_estimators` | 100 | 트리 개수 |
| `max_samples` | 256 | 각 트리의 최대 샘플 수 |
| `random_state` | 42 | 재현성을 위한 시드 |

---

#### 5.2.2 특징 추출

**이상 탐지용 특징 (8차원):**

1. 속도 (m/s)
2. 이동 거리 (미터)
3. 방향 변화율 (도)
4. 시간대 (0 ~ 23, 정규화)
5. 요일 (0 ~ 6, 정규화)
6. 속도 비율 (평균 대비)
7. 거리 비율 (평균 대비)
8. (예비)

---

#### 5.2.3 예측 결과 해석

**이상 점수 (Anomaly Score):**
- 범위: 0.0 ~ 1.0
- 높을수록 이상 패턴
- 계산: `-score_samples()` 결과를 0 ~ 1 범위로 변환

**이상 여부:**
- `isAnomaly = True`: 이상 패턴 감지
- `isAnomaly = False`: 정상 패턴

---

### 5.3 위험 점수 계산

#### 5.3.1 통합 공식

```
riskScore = w1 × lstm_anomaly_prob 
          + w2 × normalized_location_error 
          + w3 × isolation_forest_score
```

**가중치 (기본값):**

| 구성 요소 | 가중치 | 설명 |
|----------|--------|------|
| `w1` (LSTM 패턴) | 0.4 | 비정상 패턴 확률 |
| `w2` (위치 오차) | 0.3 | 위치 예측 오차 (정규화) |
| `w3` (Isolation Forest) | 0.3 | 이상 점수 |

**정규화:**
- `normalized_location_error = min(location_error / 1000.0, 1.0)`
- 최대 허용 오차: 1000미터

---

#### 5.3.2 위험 등급 분류

| 위험 점수 | 등급 | 설명 | 권장 조치 |
|----------|------|------|----------|
| 0.0 ~ 0.4 | `low` | 정상적인 이동 패턴 | 정상 모니터링 |
| 0.4 ~ 0.6 | `medium` | 약간 비정상적인 패턴 | 주의 깊은 모니터링 |
| 0.6 ~ 0.8 | `high` | 비정상적인 이동 패턴 | 보호자에게 즉시 알림 |
| 0.8 ~ 1.0 | `critical` | 매우 위험한 상황 | 즉시 알림 및 긴급 조치 |

---

## 6. 성능 및 확장성

### 6.1 성능 지표

| 지표 | 목표 | 현재 |
|------|------|------|
| API 응답 시간 | ≤ 1.5초 | ✅ |
| 이벤트 처리 시간 | ≤ 2초 | ✅ |
| 동시 요청 처리 | 100 req/s | 🚧 |
| 이벤트 처리량 | 1000 events/s | 🚧 |

---

### 6.2 확장성 전략

**수평 확장:**
- 여러 인스턴스 실행 가능
- 로드 밸런싱 지원
- 상태 비저장 설계

**수직 확장:**
- GPU 지원 (PyTorch)
- 모델 최적화 (ONNX 변환)
- 배치 처리 최적화

---

## 7. 보안 및 개인정보 보호

### 7.1 데이터 보안

- **암호화 전송**: TLS 1.3
- **데이터 저장**: 위치 데이터는 메인 플랫폼에만 저장 (AI 서비스는 읽기 전용)
- **로그**: 개인정보 제외

### 7.2 개인정보 보호

- **데이터 최소화**: 예측에 필요한 최소한의 데이터만 사용
- **익명화**: 환자 ID는 UUID 사용
- **보관 기간**: 예측 결과는 이벤트로만 전달 (저장하지 않음)

---

## 8. 모니터링 및 로깅

### 8.1 로깅

**구조화된 로깅 (structlog):**
- 요청/응답 로깅
- 예측 결과 로깅
- 에러 로깅

**로그 레벨:**
- `INFO`: 일반적인 정보
- `WARNING`: 경고
- `ERROR`: 에러

---

### 8.2 모니터링 지표

- API 응답 시간
- 예측 성공률
- 모델 성능 지표
- 이벤트 처리량

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

