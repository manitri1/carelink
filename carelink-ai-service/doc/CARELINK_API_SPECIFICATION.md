# CareLink AI Service - API 명세서 및 데이터 형식

**프로젝트명:** CareLink AI Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [API 엔드포인트](#2-api-엔드포인트)
3. [입출력 데이터 형식](#3-입출력-데이터-형식)
4. [데이터 전처리 파이프라인](#4-데이터-전처리-파이프라인)
5. [AI 모델 상세](#5-ai-모델-상세)
6. [이벤트 통신](#6-이벤트-통신)
7. [에러 처리](#7-에러-처리)

---

## 1. 시스템 개요

### 1.1 서비스 목적

CareLink AI Service는 치매 환자의 위치 데이터를 실시간으로 분석하여 비정상적인 배회 패턴을 감지하고 실종 위험을 예측하는 AI 기반 마이크로서비스입니다.

### 1.2 주요 기능

- **실시간 위험 점수 계산**: 위치 데이터 수신 시 즉시 위험 점수 계산 (지연 ≤ 1.5초)
- **LSTM/GRU 기반 패턴 분석**: 환자의 정상 이동 패턴 학습 및 예측
- **Isolation Forest 이상 탐지**: 비정상적인 배회 패턴 감지
- **이벤트 기반 통신**: Redis Pub/Sub을 통한 비동기 이벤트 처리

### 1.3 기술 스택

- **프레임워크**: FastAPI (Python 3.10+)
- **AI/ML**: PyTorch, scikit-learn
- **데이터 처리**: pandas, numpy
- **이벤트 버스**: Redis Pub/Sub
- **데이터베이스**: PostgreSQL (Supabase) - 읽기 전용

---

## 2. API 엔드포인트

### 2.0 루트 엔드포인트

#### GET `/`

서비스 기본 정보를 조회합니다.

**응답 형식:**
```json
{
  "service": "CareLink AI Service",
  "version": "1.0.0",
  "status": "running"
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |

---

### 2.1 예측 API

#### POST `/api/v1/predict`

위치 데이터를 기반으로 위험 점수를 계산합니다.

**요청 헤더:**
```
Content-Type: application/json
```

**요청 본문:**
```json
{
  "patientId": "string (필수)",
  "locationLogId": "string (선택)",
  "location": {
    "latitude": "float (필수, -90 ~ 90)",
    "longitude": "float (필수, -180 ~ 180)",
    "altitude": "float (선택, 미터)",
    "accuracy": "float (선택, 0 ~ 1000 미터)",
    "timestamp": "string (필수, ISO 8601 형식)",
    "speed": "float (선택, m/s, ≥ 0)",
    "heading": "float (선택, 도, 0 ~ 360)",
    "batteryLevel": "float (선택, 0 ~ 100)"
  },
  "includeHistory": "boolean (기본값: true)",
  "locationHistory": "array (선택, 프론트엔드에서 제공한 위치 이력)"
}
```

**locationHistory 필드 형식:**
```json
[
  {
    "latitude": "float (필수)",
    "longitude": "float (필수)",
    "timestamp": "string (필수, ISO 8601)",
    "accuracy": "float (선택)",
    "speed": "float (선택)",
    "altitude": "float (선택)",
    "heading": "float (선택)",
    "batteryLevel": "float (선택, 0 ~ 100)"
  }
]
```

**요청 예시:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "locationLogId": "660e8400-e29b-41d4-a716-446655440001",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "altitude": 50.0,
    "accuracy": 10.0,
    "timestamp": "2025-11-15T10:30:00Z",
    "speed": 1.5,
    "heading": 45.0
  },
  "includeHistory": true,
  "locationHistory": [
    {
      "latitude": 37.5660,
      "longitude": 126.9775,
      "timestamp": "2025-11-15T10:29:50Z",
      "accuracy": 10.0,
      "speed": 1.2,
      "heading": 45.0,
      "batteryLevel": 85
    },
    {
      "latitude": 37.5662,
      "longitude": 126.9777,
      "timestamp": "2025-11-15T10:29:55Z",
      "accuracy": 10.0,
      "speed": 1.5,
      "heading": 45.0,
      "batteryLevel": 84
    }
  ]
}
```

**응답 형식:**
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
      "message": "비정상적인 이동 패턴이 감지되었습니다. 환자 위치를 확인하세요."
    },
    "timestamp": "2025-11-15T10:30:01.234Z"
  }
}
```

**응답 필드 설명:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | boolean | 요청 성공 여부 |
| `prediction.riskScore` | float (0.0 ~ 1.0) | 통합 위험 점수 (높을수록 위험) |
| `prediction.riskLevel` | string | 위험 등급 (`low`/`medium`/`high`/`critical`) |
| `prediction.isAnomaly` | boolean | 이상 패턴 감지 여부 |
| `prediction.details.lstm.patternProb.normal` | float | 정상 패턴 확률 |
| `prediction.details.lstm.patternProb.anomaly` | float | 비정상 패턴 확률 |
| `prediction.details.lstm.locationError` | float | 위치 예측 오차 (미터) |
| `prediction.details.lstm.nextLocationPrediction` | object | 다음 위치 예측 (위도/경도) |
| `prediction.details.isolationForest.anomalyScore` | float (0.0 ~ 1.0) | 이상 점수 (높을수록 이상) |
| `prediction.details.isolationForest.isAnomaly` | boolean | Isolation Forest 이상 감지 여부 |
| `prediction.recommendation.action` | string | 권장 조치 |
| `prediction.recommendation.message` | string | 권장 메시지 |
| `prediction.timestamp` | string | 예측 시간 (ISO 8601) |

**위험 등급 기준:**

| 위험 점수 | 등급 | 설명 |
|----------|------|------|
| 0.0 ~ 0.4 | `low` | 정상적인 이동 패턴 |
| 0.4 ~ 0.6 | `medium` | 약간 비정상적인 패턴 |
| 0.6 ~ 0.8 | `high` | 비정상적인 이동 패턴 |
| 0.8 ~ 1.0 | `critical` | 매우 위험한 상황 |

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 400 | 잘못된 요청 (유효성 검증 실패) |
| 500 | 서버 오류 (예측 실패) |

---

### 2.2 배치 예측 API

#### POST `/api/v1/predict/batch`

여러 환자에 대한 위험 점수를 일괄 계산합니다.

**주의:** 현재 구현 중이며, 향후 완전히 지원될 예정입니다.

**요청 본문:**
```json
{
  "patientIds": ["patient-id-1", "patient-id-2", "..."],
  "timeWindow": 3600
}
```

**요청 파라미터:**
- `patientIds`: 환자 ID 배열 (필수)
- `timeWindow`: 시간 윈도우 (초, 기본값: 3600)

**응답 형식:**
```json
{
  "success": true,
  "predictions": [
    {
      "patientId": "patient-id-1",
      "prediction": { /* 예측 결과 */ }
    },
    ...
  ]
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 500 | 서버 오류 |

---

### 2.3 모델 정보 API

#### GET `/api/v1/models`

현재 사용 중인 AI 모델들의 정보를 조회합니다.

**응답 형식:**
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

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 500 | 서버 오류 |

---

#### GET `/api/v1/models/{model_id}`

특정 모델의 상세 정보를 조회합니다.

**경로 파라미터:**
- `model_id`: 모델 ID (예: `location-pattern-lstm`, `wandering-anomaly-detector`)

**응답 형식:**
```json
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
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 404 | 모델을 찾을 수 없음 |
| 500 | 서버 오류 |

---

#### DELETE `/api/v1/models/{model_id}`

특정 모델을 삭제합니다.

**경로 파라미터:**
- `model_id`: 모델 ID

**주의사항:**
- 기본 모델 (`location-pattern-lstm`, `wandering-anomaly-detector`)은 삭제할 수 없습니다.

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 204 | 성공 (내용 없음) |
| 400 | 기본 모델은 삭제할 수 없음 |
| 404 | 모델을 찾을 수 없음 |
| 500 | 서버 오류 |

---

### 2.4 모델 학습 API

#### POST `/api/v1/train`

모델 학습을 시작합니다. 학습은 백그라운드에서 비동기로 실행되며, 작업 ID를 반환합니다.

**요청 헤더:**
```
Content-Type: application/json
```

**요청 본문:**
```json
{
  "modelName": "string (필수)",
  "dataset": [
    {
      "patternType": "string (normal/anomaly/wandering)",
      "locations": [
        {
          "latitude": "float (필수, -90 ~ 90)",
          "longitude": "float (필수, -180 ~ 180)",
          "timestamp": "string (필수, ISO 8601)",
          "speed": "float (선택, m/s, ≥ 0)",
          "heading": "float (선택, 도, 0 ~ 360)",
          "accuracy": "float (선택, 0 ~ 1000 미터)",
          "altitude": "float (선택, 미터)",
          "batteryLevel": "float (선택, 0 ~ 100)"
        }
      ],
      "label": "string (normal/anomaly/wandering)"
    }
  ],
  "epochs": "integer (선택, 기본값: 100, 1 ~ 1000)",
  "batchSize": "integer (선택, 기본값: 32, 1 ~ 512)",
  "learningRate": "float (선택, 기본값: 0.001, 0.0001 ~ 1.0)",
  "hiddenDim": "integer (선택, 기본값: 128, 32 ~ 512)",
  "numLayers": "integer (선택, 기본값: 2, 1 ~ 5)",
  "dropout": "float (선택, 기본값: 0.2, 0.0 ~ 0.5)",
  "trainRatio": "float (선택, 기본값: 0.7, 0.5 ~ 0.9)",
  "valRatio": "float (선택, 기본값: 0.15, 0.05 ~ 0.3)",
  "testRatio": "float (선택, 기본값: 0.15, 0.05 ~ 0.3)"
}
```

**요청 예시:**
```json
{
  "modelName": "Anomaly Detection Model v1.0",
  "dataset": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-01-15T10:00:00Z",
          "speed": 1.2,
          "heading": 45.0,
          "accuracy": 10.0,
          "batteryLevel": 85
        }
      ],
      "label": "normal"
    }
  ],
  "epochs": 100,
  "batchSize": 32,
  "learningRate": 0.001,
  "hiddenDim": 128,
  "numLayers": 2,
  "dropout": 0.2,
  "trainRatio": 0.7,
  "valRatio": 0.15,
  "testRatio": 0.15
}
```

**응답 형식:**
```json
{
  "success": true,
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "message": "학습 작업이 시작되었습니다."
}
```

**응답 필드 설명:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `success` | boolean | 요청 성공 여부 |
| `jobId` | string | 학습 작업 ID (상태 조회 시 사용) |
| `message` | string | 응답 메시지 |

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 (학습 작업 시작됨) |
| 400 | 잘못된 요청 (유효성 검증 실패, 데이터 분할 비율 오류) |
| 500 | 서버 오류 (학습 시작 실패) |

---

#### GET `/api/v1/train/{job_id}`

학습 작업의 현재 상태를 조회합니다.

**응답 형식:**
```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "running",
  "progress": 45.5,
  "currentEpoch": 45,
  "totalEpochs": 100,
  "metrics": {
    "train_loss": [0.5, 0.4, 0.3, ...],
    "val_loss": [0.6, 0.5, 0.4, ...],
    "train_accuracy": [0.7, 0.8, 0.85, ...],
    "val_accuracy": [0.65, 0.75, 0.82, ...]
  },
  "startedAt": "2025-11-15T10:00:00Z",
  "completedAt": null,
  "error": null,
  "finalMetrics": null,
  "modelPath": null
}
```

**응답 필드 설명:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `jobId` | string | 학습 작업 ID |
| `status` | string | 작업 상태 (`running`/`completed`/`failed`) |
| `progress` | float | 진행률 (0.0 ~ 100.0) |
| `currentEpoch` | integer | 현재 에폭 |
| `totalEpochs` | integer | 전체 에폭 수 |
| `metrics` | object | 학습 메트릭 (에폭별) |
| `metrics.train_loss` | array | 학습 손실 (에폭별) |
| `metrics.val_loss` | array | 검증 손실 (에폭별) |
| `metrics.train_accuracy` | array | 학습 정확도 (에폭별) |
| `metrics.val_accuracy` | array | 검증 정확도 (에폭별) |
| `startedAt` | string | 시작 시간 (ISO 8601) |
| `completedAt` | string | 완료 시간 (ISO 8601, 완료 시) |
| `error` | string | 오류 메시지 (실패 시) |
| `finalMetrics` | object | 최종 메트릭 (완료 시) |
| `finalMetrics.test_accuracy` | float | 테스트 정확도 |
| `modelPath` | string | 저장된 모델 경로 (완료 시) |

**작업 상태:**

| 상태 | 설명 |
|------|------|
| `running` | 학습 진행 중 |
| `completed` | 학습 완료 |
| `failed` | 학습 실패 |

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 404 | 학습 작업을 찾을 수 없음 |
| 500 | 서버 오류 |

---

#### GET `/api/v1/train/{job_id}/metrics`

학습 작업의 상세 메트릭을 조회합니다.

**응답 형식:**
```json
{
  "jobId": "550e8400-e29b-41d4-a716-446655440000",
  "metrics": {
    "train_loss": [0.5, 0.4, 0.3, 0.25, ...],
    "val_loss": [0.6, 0.5, 0.4, 0.35, ...],
    "train_accuracy": [0.7, 0.8, 0.85, 0.88, ...],
    "val_accuracy": [0.65, 0.75, 0.82, 0.85, ...]
  }
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 404 | 학습 작업을 찾을 수 없음 |
| 500 | 서버 오류 |

---

#### GET `/api/v1/train`

모든 학습 작업 목록을 조회합니다.

**응답 형식:**
```json
[
  {
    "jobId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "completed",
    "progress": 100.0,
    "startedAt": "2025-11-15T10:00:00Z",
    "completedAt": "2025-11-15T10:30:00Z"
  },
  {
    "jobId": "660e8400-e29b-41d4-a716-446655440001",
    "status": "running",
    "progress": 45.5,
    "startedAt": "2025-11-15T11:00:00Z",
    "completedAt": null
  }
]
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 500 | 서버 오류 |

---

### 2.5 데이터셋 관리 API

#### GET `/api/v1/datasets`

모든 데이터셋의 목록을 조회합니다.

**응답 형식:**
```json
{
  "datasets": [
    {
      "id": "dataset-uuid",
      "name": "Training Dataset v1",
      "created_at": "2025-11-15T10:00:00Z",
      "updated_at": "2025-11-15T10:00:00Z",
      "config": {},
      "statistics": {
        "total_items": 100,
        "total_locations": 5000,
        "pattern_types": {"normal": 60, "anomaly": 30, "wandering": 10},
        "labels": {"normal": 60, "anomaly": 30, "wandering": 10},
        "avg_locations_per_item": 50
      },
      "data_size": 100
    }
  ],
  "total": 1
}
```

#### GET `/api/v1/datasets/{dataset_id}`

특정 데이터셋의 상세 정보를 조회합니다.

#### POST `/api/v1/datasets`

새로운 데이터셋을 생성합니다.

**요청 본문:**
```json
{
  "name": "Training Dataset v1",
  "data": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-11-15T10:00:00Z"
        }
      ],
      "label": "normal"
    }
  ],
  "config": {}
}
```

#### DELETE `/api/v1/datasets/{dataset_id}`

특정 데이터셋을 삭제합니다.

#### GET `/api/v1/datasets/{dataset_id}/samples`

데이터셋의 샘플 데이터를 조회합니다.

**경로 파라미터:**
- `dataset_id`: 데이터셋 ID

**쿼리 파라미터:**
- `limit`: 샘플 개수 (기본값: 10, 최대: 100, 최소: 1)
- `offset`: 오프셋 (기본값: 0, 최소: 0)

**응답 형식:**
```json
{
  "dataset_id": "dataset-uuid",
  "samples": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-11-15T10:00:00Z"
        }
      ],
      "label": "normal"
    }
  ],
  "limit": 10,
  "offset": 0,
  "count": 10
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 404 | 데이터셋을 찾을 수 없음 |
| 500 | 서버 오류 |

---

### 2.6 평가 API

#### POST `/api/v1/evaluate`

모델 평가를 실행합니다.

**요청 본문:**
```json
{
  "model_path": "./models/location_pattern_lstm.pth",
  "test_data": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-11-15T10:00:00Z"
        }
      ],
      "label": "normal"
    }
  ],
  "model_config": {
    "hidden_dim": 128,
    "num_layers": 2,
    "dropout": 0.2
  }
}
```

**응답 형식:**
```json
{
  "eval_id": "eval-uuid",
  "model_path": "./models/location_pattern_lstm.pth",
  "metrics": {
    "accuracy": 0.94,
    "precision": 0.92,
    "recall": 0.95,
    "f1_score": 0.93
  },
  "confusion_matrix": [[50, 2], [3, 45]],
  "classification_report": {
    "normal": {"precision": 0.94, "recall": 0.96, "f1-score": 0.95},
    "anomaly": {"precision": 0.96, "recall": 0.94, "f1-score": 0.95}
  },
  "test_samples": 100,
  "evaluated_at": "2025-11-15T10:30:00Z"
}
```

#### POST `/api/v1/evaluate/analyze`

평가 결과를 분석합니다.

**요청 본문:**
```json
{
  "evaluation_result": {
    "metrics": {
      "accuracy": 0.94,
      "precision": 0.92,
      "recall": 0.95,
      "f1_score": 0.93
    }
  }
}
```

**응답 형식:**
```json
{
  "overall_performance": "excellent",
  "recommendations": []
}
```

#### POST `/api/v1/evaluate/suggest-config`

재학습 설정을 제안합니다.

**응답 형식:**
```json
{
  "suggestions": {
    "epochs": 100,
    "batch_size": 32,
    "learning_rate": 0.001,
    "hidden_dim": 128,
    "num_layers": 2,
    "dropout": 0.2
  }
}
```

---

### 2.7 학습 API 개선

#### POST `/api/v1/train/{job_id}/analyze`

학습 결과를 분석하여 개선 방안을 제안합니다.

**응답 형식:**
```json
{
  "job_id": "job-uuid",
  "analysis": {
    "overall_performance": "excellent",
    "metrics": {
      "test_accuracy": 0.94,
      "val_loss": 0.25
    }
  },
  "recommendations": []
}
```

#### POST `/api/v1/train/suggest-config`

재학습 설정을 제안합니다.

**요청 본문:**
```json
{
  "job_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**응답 형식:**
```json
{
  "suggestions": {
    "epochs": 150,
    "batch_size": 32,
    "learning_rate": 0.0005,
    "hidden_dim": 256,
    "num_layers": 3,
    "dropout": 0.3
  }
}
```

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 성공 |
| 404 | 학습 작업을 찾을 수 없음 |
| 500 | 서버 오류 |

---

### 2.8 헬스 체크 API

#### GET `/health`

서비스 상태를 확인합니다. 컴포넌트별 헬스 체크 및 메트릭 정보를 포함합니다.

**응답 형식:**
```json
{
  "status": "healthy",
  "service": "carelink-ai-service",
  "version": "1.0.0",
  "components": {
    "database": {
      "status": "healthy",
      "type": "file_storage"
    },
    "storage": {
      "status": "healthy"
    },
    "models": {
      "status": "healthy",
      "path": "./models"
    }
  },
  "metrics": {
    "active_training_jobs": 0,
    "total_datasets": 5,
    "total_models": 2
  }
}
```

**응답 필드 설명:**

| 필드 | 타입 | 설명 |
|------|------|------|
| `status` | string | 전체 서비스 상태 (`healthy`/`degraded`/`unhealthy`) |
| `service` | string | 서비스 이름 |
| `version` | string | 서비스 버전 |
| `components.database` | object | 데이터베이스 상태 |
| `components.storage` | object | 저장소 상태 |
| `components.models` | object | 모델 상태 |
| `metrics.active_training_jobs` | integer | 활성 학습 작업 수 |
| `metrics.total_datasets` | integer | 전체 데이터셋 수 |
| `metrics.total_models` | integer | 전체 모델 수 |

**HTTP 상태 코드:**

| 코드 | 설명 |
|------|------|
| 200 | 서비스 정상 |
| 503 | 서비스 사용 불가 (일부 컴포넌트 오류) |

---

## 3. 입출력 데이터 형식

### 3.1 입력 데이터 형식

#### 3.1.1 위치 데이터 (LocationData)

```typescript
interface LocationData {
  latitude: number;       // 위도 (-90 ~ 90)
  longitude: number;     // 경도 (-180 ~ 180)
  altitude?: number;     // 고도 (미터)
  accuracy?: number;      // 정확도 (0 ~ 1000 미터)
  timestamp: string;     // 타임스탬프 (ISO 8601)
  speed?: number;        // 속도 (m/s, ≥ 0)
  heading?: number;       // 방향 (도, 0 ~ 360)
  batteryLevel?: number; // 배터리 레벨 (0 ~ 100)
}
```

**LocationHistoryItem (위치 이력 항목):**
```typescript
interface LocationHistoryItem {
  latitude: number;       // 위도 (-90 ~ 90)
  longitude: number;     // 경도 (-180 ~ 180)
  timestamp: string;     // 타임스탬프 (ISO 8601)
  accuracy?: number;      // 정확도 (0 ~ 1000 미터)
  speed?: number;        // 속도 (m/s, ≥ 0)
  altitude?: number;     // 고도 (미터)
  heading?: number;       // 방향 (도, 0 ~ 360)
  batteryLevel?: number; // 배터리 레벨 (0 ~ 100)
}
```

**필수 필드:**
- `latitude`: 위도
- `longitude`: 경도
- `timestamp`: 타임스탬프 (ISO 8601 형식, 예: `2025-11-15T10:30:00Z`)

**선택 필드:**
- `altitude`: 고도 (미터)
- `accuracy`: 위치 정확도 (0 ~ 1000 미터)
- `speed`: 이동 속도 (m/s)
- `heading`: 이동 방향 (도, 0 ~ 360)
- `batteryLevel`: 배터리 레벨 (0 ~ 100)

**유효성 검증 규칙:**

| 필드 | 규칙 |
|------|------|
| `latitude` | -90 ≤ latitude ≤ 90 |
| `longitude` | -180 ≤ longitude ≤ 180 |
| `accuracy` | 0 ≤ accuracy ≤ 1000 |
| `speed` | speed ≥ 0 |
| `heading` | 0 ≤ heading ≤ 360 |
| `batteryLevel` | 0 ≤ batteryLevel ≤ 100 |
| `timestamp` | 유효한 ISO 8601 형식 |

---

#### 3.1.2 위치 이력 데이터 (LocationHistory)

최근 위치 이력은 다음 형식의 배열입니다. 프론트엔드에서 `locationHistory` 필드로 제공할 수 있습니다:

```json
[
  {
    "latitude": 37.5660,
    "longitude": 126.9775,
    "timestamp": "2025-11-15T10:29:50Z",
    "accuracy": 10.0,
    "speed": 1.2,
    "heading": 45.0,
    "altitude": 50.0,
    "batteryLevel": 85
  },
  {
    "latitude": 37.5662,
    "longitude": 126.9777,
    "timestamp": "2025-11-15T10:29:55Z",
    "accuracy": 10.0,
    "speed": 1.5,
    "heading": 45.0,
    "altitude": 50.0,
    "batteryLevel": 84
  },
  ...
]
```

**이력 데이터 요구사항:**
- 최대 60개 (5분간의 데이터, 5초 간격)
- 시간순으로 정렬되어야 함 (오래된 것부터 최신 순)
- 각 항목은 `LocationHistoryItem` 형식을 따름
- `locationHistory` 필드가 제공되지 않으면 서버에서 자동으로 조회 (includeHistory=true인 경우)

---

### 3.2 출력 데이터 형식

#### 3.2.1 예측 결과 (PredictionResponse)

```typescript
interface PredictionResponse {
  success: boolean;
  prediction: {
    riskScore: number;           // 0.0 ~ 1.0
    riskLevel: string;            // "low" | "medium" | "high" | "critical"
    isAnomaly: boolean;
    details: {
      lstm: {
        patternProb: {
          normal: number;         // 0.0 ~ 1.0
          anomaly: number;        // 0.0 ~ 1.0
        };
        locationError: number;    // 미터
        nextLocationPrediction?: {
          latitude: number;
          longitude: number;
        };
      };
      isolationForest: {
        anomalyScore: number;     // 0.0 ~ 1.0
        isAnomaly: boolean;
      };
    };
    recommendation: {
      action: string;
      message: string;
    };
    timestamp: string;            // ISO 8601
  };
}
```

---

### 3.3 데이터 흐름

```
[위치 데이터 수신]
    ↓
[데이터 검증]
    ↓
[위치 이력 조회] (includeHistory=true인 경우)
    ↓
[데이터 전처리]
    ├─ 결측치 보정
    ├─ 특징 추출 (속도, 거리, 방향 등)
    └─ 정규화
    ↓
[LSTM 모델 예측]
    ├─ 패턴 분류 (정상/비정상)
    └─ 다음 위치 예측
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
[예측 결과 반환]
```

---

## 4. 데이터 전처리 파이프라인

### 4.1 전처리 단계

#### 4.1.1 데이터프레임 생성

위치 데이터와 이력을 pandas DataFrame으로 변환합니다.

**입력:**
- 현재 위치 데이터 (Dict)
- 위치 이력 (List[Dict])

**출력:**
- pandas DataFrame (컬럼: `latitude`, `longitude`, `timestamp`, `speed`, `heading`, `accuracy`, `batteryLevel`)

---

#### 4.1.2 결측치 보정

**전략:**
1. 최근 5분 윈도우 평균값으로 보정
2. Forward fill (이전 값으로 채우기)
3. Backward fill (다음 값으로 채우기)

**보정 대상:**
- `speed`: 이전 위치와의 거리/시간으로 계산
- `heading`: 이전 위치와의 방향으로 계산
- `accuracy`: 기본값 1000m
- `batteryLevel`: 기본값 100%

---

#### 4.1.3 특징 추출

**추출되는 특징:**

| 특징 | 설명 | 계산 방법 |
|------|------|----------|
| `speed` | 이동 속도 (m/s) | 거리 / 시간 간격 |
| `distance` | 이동 거리 (미터) | Haversine 공식 |
| `heading` | 이동 방향 (도) | 이전 위치와의 각도 |
| `time_delta` | 시간 간격 (초) | 타임스탬프 차이 |

**Haversine 거리 계산:**
```
R = 6371000  // 지구 반지름 (미터)
dlat = lat2 - lat1
dlon = lon2 - lon1
a = sin²(dlat/2) + cos(lat1) × cos(lat2) × sin²(dlon/2)
c = 2 × atan2(√a, √(1-a))
distance = R × c
```

---

#### 4.1.4 특징 벡터 생성

**특징 벡터 구성 (8차원):**

| 인덱스 | 특징 | 정규화 방법 |
|--------|------|------------|
| 0 | 위도 | `latitude / 90.0` (-1 ~ 1) |
| 1 | 경도 | `longitude / 180.0` (-1 ~ 1) |
| 2 | 속도 | `speed / 50.0` (0 ~ 1, 최대 50 m/s) |
| 3 | 방향 | `heading / 360.0` (0 ~ 1) |
| 4 | 이동 거리 | `distance / 1000.0` (0 ~ 1, 최대 1000m) |
| 5 | 시간 간격 | `time_delta / 300.0` (0 ~ 1, 최대 5분) |
| 6 | 배터리 레벨 | `batteryLevel / 100.0` (0 ~ 1) |
| 7 | 위치 정확도 | `accuracy / 1000.0` (0 ~ 1, 최대 1000m) |

**시퀀스 길이:**
- 기본값: 60 (5분간의 데이터, 5초 간격)
- 데이터가 부족한 경우: 마지막 값으로 패딩
- 데이터가 많은 경우: 최근 60개만 사용

**최종 특징 벡터 형태:**
```
shape: [sequence_length, feature_dim]
예: [60, 8]
```

---

## 5. AI 모델 상세

### 5.1 LSTM 모델

#### 5.1.1 모델 구조

```
Input: [batch_size, sequence_length, feature_dim]
    ↓
LSTM Layer (2 layers, hidden_dim=128, dropout=0.2)
    ↓
Last Hidden State
    ├─ Location Head → [위도, 경도] 예측
    └─ Pattern Head → [정상, 비정상] 확률
```

**하이퍼파라미터:**

| 파라미터 | 값 | 설명 |
|----------|-----|------|
| `input_dim` | 8 | 입력 특징 차원 |
| `hidden_dim` | 128 | LSTM 은닉층 크기 |
| `num_layers` | 2 | LSTM 레이어 수 |
| `dropout` | 0.2 | 드롭아웃 비율 |
| `output_dim` | 2 | 출력 차원 (위도/경도) |

---

#### 5.1.2 출력

**패턴 분류 확률:**
- `patternProb[0]`: 정상 패턴 확률
- `patternProb[1]`: 비정상 패턴 확률
- 합계: 1.0 (Softmax 적용)

**위치 예측:**
- `nextLocationPrediction.latitude`: 다음 위치 위도 예측
- `nextLocationPrediction.longitude`: 다음 위치 경도 예측

**위치 오차:**
- 실제 위치와 예측 위치 간의 Haversine 거리 (미터)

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

| 인덱스 | 특징 | 설명 |
|--------|------|------|
| 0 | 속도 | 이동 속도 (m/s) |
| 1 | 이동 거리 | 이전 위치와의 거리 (미터) |
| 2 | 방향 변화율 | 방향 변화량 (도) |
| 3 | 시간 (시간) | 시간대 (0 ~ 23, 정규화) |
| 4 | 요일 | 요일 (0 ~ 6, 정규화) |
| 5 | 속도 비율 | 평균 속도 대비 현재 속도 |
| 6 | 거리 비율 | 평균 거리 대비 현재 거리 |
| 7 | (예비) | 향후 확장용 |

---

#### 5.2.3 출력

**이상 점수 (Anomaly Score):**
- 범위: 0.0 ~ 1.0
- 높을수록 이상 패턴
- 계산: `-score_samples()` 결과를 0 ~ 1 범위로 변환

**이상 여부 (Is Anomaly):**
- `True`: 이상 패턴 감지
- `False`: 정상 패턴

---

### 5.3 위험 점수 계산

#### 5.3.1 통합 위험 점수 공식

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

**최종 위험 점수:**
- 범위: 0.0 ~ 1.0
- 클리핑: `max(0.0, min(1.0, riskScore))`

---

## 6. 이벤트 통신

### 6.1 구독 이벤트

#### `location.received`

위치 데이터가 수신되었을 때 발행되는 이벤트입니다.

**이벤트 형식:**
```json
{
  "type": "location.received",
  "payload": {
    "locationLog": {
      "id": "location-log-id",
      "patientId": "patient-id",
      "deviceId": "device-id",
      "latitude": 37.5665,
      "longitude": 126.9780,
      "accuracy": 10.0,
      "timestamp": "2025-11-15T10:30:00Z",
      "speed": 1.5,
      "heading": 45.0,
      "batteryLevel": 80
    },
    "patientId": "patient-id",
    "deviceId": "device-id"
  },
  "timestamp": "2025-11-15T10:30:00Z",
  "source": "carelink-main"
}
```

**처리 흐름:**
1. 이벤트 수신
2. 위치 데이터 추출
3. AI 예측 수행
4. 예측 결과 이벤트 발행

---

### 6.2 발행 이벤트

#### `ai.prediction`

AI 예측이 완료되었을 때 발행되는 이벤트입니다.

**이벤트 형식:**
```json
{
  "type": "ai.prediction",
  "payload": {
    "patientId": "patient-id",
    "riskScore": 0.65,
    "isAnomaly": true,
    "predictionId": "pred-patient-id-2025-11-15T10:30:01Z"
  },
  "timestamp": "2025-11-15T10:30:01.234Z",
  "source": "carelink-ai-service"
}
```

**구독자:**
- Geo-fencing 서비스 (위험 점수 기반 경보)
- 긴급 신고 서비스 (자동 신고 트리거)
- 메인 플랫폼 (대시보드 업데이트)

---

## 7. 에러 처리

### 7.1 표준 에러 응답 형식

```json
{
  "error_code": "ERROR_CODE",
  "message": "에러 메시지",
  "details": {
    "field": "추가 정보"
  },
  "timestamp": "2025-11-15T10:30:00Z"
}
```

### 7.2 주요 에러 코드

#### 데이터셋 관련
| HTTP 코드 | 에러 코드 | 설명 |
|----------|----------|------|
| 404 | `DATASET_001` | 데이터셋을 찾을 수 없음 |
| 500 | `DATASET_002` | 데이터셋 생성 실패 |
| 500 | `DATASET_003` | 데이터셋 조회 실패 |
| 500 | `DATASET_004` | 데이터셋 삭제 실패 |
| 500 | `DATASET_005` | 데이터셋 목록 조회 실패 |

#### 학습 작업 관련
| HTTP 코드 | 에러 코드 | 설명 |
|----------|----------|------|
| 404 | `TRAINING_001` | 학습 작업을 찾을 수 없음 |
| 500 | `TRAINING_002` | 학습 작업 생성 실패 |
| 500 | `TRAINING_003` | 학습 작업 조회 실패 |
| 400 | `TRAINING_004` | 잘못된 하이퍼파라미터 |
| 400 | `TRAINING_007` | 학습 작업이 완료되지 않음 |
| 500 | `TRAINING_008` | 학습 결과 분석 실패 |
| 500 | `TRAINING_009` | 설정 제안 실패 |
| 500 | `TRAINING_010` | 작업 목록 조회 실패 |

#### 모델 관련
| HTTP 코드 | 에러 코드 | 설명 |
|----------|----------|------|
| 404 | `MODEL_001` | 모델을 찾을 수 없음 |
| 500 | `MODEL_002` | 모델 로드 실패 |
| 500 | `MODEL_003` | 모델 저장 실패 |
| 500 | `MODEL_004` | 모델 삭제 실패 |
| 500 | `MODEL_005` | 모델 목록 조회 실패 |
| 500 | `MODEL_006` | 모델 조회 실패 |

#### 평가 관련
| HTTP 코드 | 에러 코드 | 설명 |
|----------|----------|------|
| 500 | `EVALUATION_001` | 평가 실패 |
| 404 | `EVALUATION_002` | 평가 결과를 찾을 수 없음 |
| 400 | `EVALUATION_003` | 잘못된 평가 데이터 |

#### 일반 에러
| HTTP 코드 | 에러 코드 | 설명 |
|----------|----------|------|
| 400 | `INVALID_LOCATION` | 잘못된 위치 데이터 |
| 400 | `MISSING_REQUIRED_FIELD` | 필수 필드 누락 |
| 400 | `INVALID_TIMESTAMP` | 잘못된 타임스탬프 형식 |
| 400 | `VALIDATION_001` | 유효성 검증 실패 |
| 404 | `PATIENT_NOT_FOUND` | 환자를 찾을 수 없음 |
| 500 | `PREDICTION_FAILED` | 예측 실패 |
| 500 | `INTERNAL_001` | 내부 서버 오류 |
| 503 | `SERVICE_UNAVAILABLE` | 서비스 사용 불가 |

---

## 8. 성능 요구사항

### 8.1 응답 시간

| 작업 | 목표 | 현재 |
|------|------|------|
| 예측 API 응답 | ≤ 1.5초 | ✅ |
| 이벤트 처리 | ≤ 2초 | ✅ |
| 배치 예측 (10명) | ≤ 10초 | 🚧 |

### 8.2 처리량

| 지표 | 목표 |
|------|------|
| 동시 요청 | 100 req/s |
| 이벤트 처리 | 1000 events/s |

---

**문서 버전:** 1.1  
**최종 수정일:** 2025년 1월  
**주요 변경사항:**
- 예측 API에 `locationHistory` 필드 추가 (프론트엔드에서 위치 이력 직접 제공 가능)
- 모델 정보 API에 `GET /api/v1/models/{model_id}` 엔드포인트 추가
- 모델 삭제 API `DELETE /api/v1/models/{model_id}` 추가
- 학습 설정 제안 API 수정 (쿼리 파라미터 → 요청 본문)
- 데이터셋 샘플 조회 API 응답 형식 및 상세 설명 추가
- 루트 엔드포인트 `GET /` 추가

