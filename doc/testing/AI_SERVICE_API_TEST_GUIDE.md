# 🧪 AI 서비스 API 테스트 가이드

**프로젝트명:** CareLink AI Service  
**버전:** 1.0  
**작성일:** 2025년 1월  
**대상:** 개발자, QA 엔지니어

---

## 📋 목차

1. [개요](#1-개요)
2. [테스트 환경 요구사항](#2-테스트-환경-요구사항)
3. [사전 준비 사항](#3-사전-준비-사항)
4. [단계별 테스트 가이드](#4-단계별-테스트-가이드)
5. [테스트 체크리스트](#5-테스트-체크리스트)
6. [문제 해결 가이드](#6-문제-해결-가이드)
7. [부록](#7-부록)

---

## 1. 개요

### 1.1 테스트 가이드 목적

본 문서는 CareLink AI Service의 모든 API를 단계적으로 테스트할 수 있도록 안내하는 종합 가이드입니다. 헬스 체크부터 시작하여 예측, 학습, 평가까지 모든 기능을 순차적으로 검증할 수 있습니다.

### 1.2 테스트 범위

- ✅ 헬스 체크 및 서비스 상태 확인
- ✅ 모델 정보 조회
- ✅ 데이터셋 관리 (CRUD)
- ✅ 예측 API (단일/배치)
- ✅ 학습 API (모델 학습 및 관리)
- ✅ 평가 API (모델 성능 평가)

### 1.3 테스트 방법

**웹 UI를 통한 테스트 (권장)**
- `/admin/ai-service-test` 페이지에서 모든 API를 테스트할 수 있습니다.
- 각 API별로 "목업 데이터 생성" 버튼을 제공하여 쉽게 테스트할 수 있습니다.
- 요청/응답을 시각적으로 확인할 수 있습니다.

**직접 API 호출**
- curl, Postman, 또는 다른 HTTP 클라이언트를 사용하여 직접 API를 호출할 수 있습니다.
- 본 가이드의 예제를 참고하여 테스트하세요.

---

## 2. 테스트 환경 요구사항

### 2.1 서비스 실행 환경

- **AI 서비스:** FastAPI (포트 3001)
- **프론트엔드:** Next.js (포트 3000)
- **Python:** 3.10 이상
- **Node.js:** 18 이상

### 2.2 필수 서비스

- AI 서비스가 실행 중이어야 합니다.
- Next.js 개발 서버가 실행 중이어야 합니다 (웹 UI 사용 시).

### 2.3 네트워크 설정

- AI 서비스 URL: `http://localhost:3001`
- 프록시 URL: `http://localhost:3000/api/ai-service` (웹 UI 사용 시)

---

## 3. 사전 준비 사항

### 3.1 서비스 시작 확인

AI 서비스가 정상적으로 실행 중인지 확인:

```bash
# AI 서비스 실행 확인
curl http://localhost:3001/
```

예상 응답:
```json
{
  "service": "CareLink AI Service",
  "version": "1.0.0",
  "status": "running"
}
```

### 3.2 웹 UI 접속

브라우저에서 다음 URL로 접속:
```
http://localhost:3000/admin/ai-service-test
```

### 3.3 테스트 도구

**웹 UI (권장)**
- `/admin/ai-service-test` 페이지 사용
- 목업 데이터 자동 생성 기능 제공
- 요청/응답 시각화

**직접 API 호출**
- curl
- Postman
- HTTPie
- 브라우저 개발자 도구

---

## 4. 단계별 테스트 가이드

### 4.1 1단계: 헬스 체크 (기본 연결 확인)

#### 4.1.1 기본 정보 조회 - `GET /`

**목적:** 서비스 기본 정보 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/` 또는 웹 UI에서 "헬스" 탭 선택

**예상 응답:**
```json
{
  "service": "CareLink AI Service",
  "version": "1.0.0",
  "status": "running"
}
```

**확인 사항:**
- ✅ 서비스가 실행 중인지 확인 (`status: "running"`)
- ✅ 버전 정보가 정상적으로 반환되는지 확인
- ✅ 응답 시간이 적절한지 확인 (1초 이내)

**curl 예제:**
```bash
curl http://localhost:3001/
```

#### 4.1.2 상세 헬스 체크 - `GET /health`

**목적:** 컴포넌트별 상태 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/health`

**예상 응답:**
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
      "path": "/path/to/models"
    }
  },
  "metrics": {
    "active_training_jobs": 0,
    "total_datasets": 0,
    "total_models": 0
  }
}
```

**확인 사항:**
- ✅ 전체 상태가 `healthy`인지 확인
- ✅ 모든 컴포넌트가 `healthy`인지 확인
  - `database`: 데이터베이스/저장소 상태
  - `storage`: 파일 저장소 접근 가능 여부
  - `models`: 모델 파일 경로 접근 가능 여부
- ✅ 메트릭 정보가 정상적으로 반환되는지 확인

**curl 예제:**
```bash
curl http://localhost:3001/health
```

**문제 해결:**
- `status: "unhealthy"`인 경우: 해당 컴포넌트의 오류 메시지를 확인하세요.
- 저장소 오류: 모델 저장 경로가 올바른지 확인하세요.

---

### 4.2 2단계: 모델 정보 조회 (읽기 전용)

#### 4.2.1 모델 목록 조회 - `GET /api/v1/models`

**목적:** 사용 가능한 모델 목록 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/models`
- **웹 UI:** "모델" 탭 선택

**예상 응답:**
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

**확인 사항:**
- ✅ 모델 목록이 정상적으로 반환되는지 확인
- ✅ 기본 모델(`location-pattern-lstm`, `wandering-anomaly-detector`)이 포함되어 있는지 확인
- ✅ 각 모델의 성능 지표가 포함되어 있는지 확인
- ✅ 모델 타입(`LSTM`, `IsolationForest`)이 올바른지 확인

**curl 예제:**
```bash
curl http://localhost:3001/api/v1/models
```

#### 4.2.2 특정 모델 조회 - `GET /api/v1/models/{model_id}`

**목적:** 특정 모델의 상세 정보 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/models/location-pattern-lstm`
- **파라미터:**
  - `model_id`: 모델 식별자 (예: `location-pattern-lstm`)

**예상 응답:**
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

**확인 사항:**
- ✅ 요청한 모델의 정보가 정상적으로 반환되는지 확인
- ✅ 존재하지 않는 모델 ID인 경우 404 오류가 반환되는지 확인

**curl 예제:**
```bash
curl http://localhost:3001/api/v1/models/location-pattern-lstm
```

---

### 4.3 3단계: 데이터셋 관리 (기본 CRUD)

#### 4.3.1 데이터셋 목록 조회 - `GET /api/v1/datasets`

**목적:** 기존 데이터셋 목록 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/datasets`
- **웹 UI:** "데이터셋" 탭 선택

**예상 응답:**
```json
{
  "datasets": [],
  "total": 0
}
```

**확인 사항:**
- ✅ 빈 목록이라도 정상 응답이 반환되는지 확인
- ✅ `total` 필드가 정확한지 확인

**curl 예제:**
```bash
curl http://localhost:3001/api/v1/datasets
```

#### 4.3.2 데이터셋 생성 - `POST /api/v1/datasets`

**목적:** 새 데이터셋 생성

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/datasets`
- **Content-Type:** `application/json`
- **웹 UI:** "목업 데이터 생성" 버튼 사용

**요청 본문 예제:**
```json
{
  "name": "test-dataset-001",
  "data": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-01-15T10:00:00Z",
          "speed": 1.5,
          "heading": 90,
          "accuracy": 10,
          "altitude": 50,
          "batteryLevel": 80
        },
        {
          "latitude": 37.5666,
          "longitude": 126.9781,
          "timestamp": "2025-01-15T10:00:05Z",
          "speed": 1.6,
          "heading": 91,
          "accuracy": 10,
          "altitude": 51,
          "batteryLevel": 79
        }
      ],
      "label": "normal"
    },
    {
      "patternType": "anomaly",
      "locations": [
        {
          "latitude": 37.5700,
          "longitude": 126.9800,
          "timestamp": "2025-01-15T11:00:00Z",
          "speed": 5.0,
          "heading": 180,
          "accuracy": 15,
          "altitude": 60,
          "batteryLevel": 75
        }
      ],
      "label": "anomaly"
    }
  ],
  "config": {}
}
```

**예상 응답:**
```json
{
  "id": "dataset-12345",
  "name": "test-dataset-001",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z",
  "config": {},
  "statistics": {
    "total_samples": 2,
    "normal_samples": 1,
    "anomaly_samples": 1
  },
  "data_size": 2
}
```

**확인 사항:**
- ✅ 데이터셋이 생성되고 고유 ID가 반환되는지 확인
- ✅ 생성된 데이터셋을 목록에서 조회할 수 있는지 확인
- ✅ 통계 정보가 정상적으로 계산되는지 확인

**curl 예제:**
```bash
curl -X POST http://localhost:3001/api/v1/datasets \
  -H "Content-Type: application/json" \
  -d '{
    "name": "test-dataset-001",
    "data": [...],
    "config": {}
  }'
```

#### 4.3.3 데이터셋 상세 조회 - `GET /api/v1/datasets/{dataset_id}`

**목적:** 특정 데이터셋의 상세 정보 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/datasets/{dataset_id}`
- **파라미터:**
  - `dataset_id`: 데이터셋 식별자

**확인 사항:**
- ✅ 생성한 데이터셋의 정보가 정상적으로 반환되는지 확인
- ✅ 존재하지 않는 데이터셋 ID인 경우 404 오류가 반환되는지 확인

---

### 4.4 4단계: 예측 API (핵심 기능)

#### 4.4.1 단일 예측 - `POST /api/v1/predict`

**목적:** 단일 환자의 위험 점수 예측

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/predict`
- **Content-Type:** `application/json`
- **웹 UI:** "예측" 탭 → "목업 데이터 생성" 버튼 사용

**요청 본문 예제:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-1234567890ab",
  "locationLogId": "660e8400-e29b-41d4-a716-1234567890ab",
  "location": {
    "latitude": 37.5665,
    "longitude": 126.9780,
    "timestamp": "2025-01-15T10:00:00Z",
    "altitude": 50.0,
    "accuracy": 10.0,
    "speed": 1.5,
    "heading": 45.0,
    "batteryLevel": 85
  },
  "includeHistory": true,
  "locationHistory": [
    {
      "latitude": 37.5664,
      "longitude": 126.9779,
      "timestamp": "2025-01-15T09:59:55Z",
      "accuracy": 10,
      "speed": 1.4,
      "heading": 44,
      "altitude": 49,
      "batteryLevel": 86
    }
  ]
}
```

**예상 응답:**
```json
{
  "success": true,
  "prediction": {
    "riskScore": 0.25,
    "riskLevel": "low",
    "isAnomaly": false,
    "details": {
      "lstm": {
        "patternProb": {
          "normal": 0.85,
          "anomaly": 0.15
        },
        "locationError": 12.5,
        "nextLocationPrediction": {
          "latitude": 37.5666,
          "longitude": 126.9781
        }
      },
      "isolationForest": {
        "anomalyScore": 0.22,
        "isAnomaly": false
      }
    },
    "recommendation": {
      "action": "monitor",
      "message": "정상 패턴으로 보입니다. 계속 모니터링하세요."
    },
    "timestamp": "2025-01-15T10:00:00Z"
  }
}
```

**확인 사항:**
- ✅ `riskScore`가 0.0 ~ 1.0 사이의 값인지 확인
- ✅ `riskLevel`이 `low`, `medium`, `high`, `critical` 중 하나인지 확인
- ✅ `details`에 LSTM과 IsolationForest 정보가 포함되어 있는지 확인
- ✅ `recommendation`이 포함되어 있는지 확인
- ✅ `timestamp`가 현재 시간과 유사한지 확인

**curl 예제:**
```bash
curl -X POST http://localhost:3001/api/v1/predict \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "550e8400-e29b-41d4-a716-1234567890ab",
    "location": {
      "latitude": 37.5665,
      "longitude": 126.9780,
      "timestamp": "2025-01-15T10:00:00Z"
    },
    "includeHistory": true
  }'
```

#### 4.4.2 배치 예측 - `POST /api/v1/predict/batch`

**목적:** 여러 환자에 대한 일괄 위험 점수 예측

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/predict/batch`
- **Content-Type:** `application/json`
- **웹 UI:** "예측" 탭 → 배치 예측 섹션 → "목업 데이터 생성" 버튼 사용

**요청 본문 예제:**
```json
{
  "patientIds": [
    "550e8400-e29b-41d4-a716-1234567890ab",
    "550e8400-e29b-41d4-a716-1234567890cd",
    "550e8400-e29b-41d4-a716-1234567890ef"
  ],
  "timeWindow": 3600
}
```

**예상 응답:**
```json
{
  "success": true,
  "predictions": [
    {
      "patientId": "550e8400-e29b-41d4-a716-1234567890ab",
      "prediction": {
        "riskScore": 0.25,
        "riskLevel": "low",
        "isAnomaly": false,
        "details": {...},
        "recommendation": {...},
        "timestamp": "2025-01-15T10:00:00Z"
      }
    }
  ]
}
```

**확인 사항:**
- ✅ 여러 환자 ID가 정상적으로 처리되는지 확인
- ✅ `predictions` 배열이 반환되는지 확인
- ✅ 각 예측 결과에 `patientId`가 포함되어 있는지 확인
- ✅ `timeWindow`가 정수로 전달되는지 확인 (초 단위)

**curl 예제:**
```bash
curl -X POST http://localhost:3001/api/v1/predict/batch \
  -H "Content-Type: application/json" \
  -d '{
    "patientIds": [
      "550e8400-e29b-41d4-a716-1234567890ab",
      "550e8400-e29b-41d4-a716-1234567890cd"
    ],
    "timeWindow": 3600
  }'
```

---

### 4.5 5단계: 학습 API (시간 소요 작업)

#### 4.5.1 학습 작업 시작 - `POST /api/v1/train`

**목적:** 모델 학습 시작

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/train`
- **Content-Type:** `application/json`
- **웹 UI:** "학습" 탭 → "목업 데이터 생성" 버튼 사용

**요청 본문 예제:**
```json
{
  "modelName": "test-model-001",
  "dataset": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-01-15T10:00:00Z",
          "speed": 1.5,
          "heading": 90,
          "accuracy": 10,
          "altitude": 50,
          "batteryLevel": 80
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

**예상 응답:**
```json
{
  "success": true,
  "jobId": "job-12345-67890",
  "message": "학습 작업이 시작되었습니다."
}
```

**확인 사항:**
- ✅ `jobId`가 반환되는지 확인 (상태 조회에 사용)
- ✅ `success: true`인지 확인
- ✅ 학습 작업이 백그라운드에서 시작되는지 확인

**주의사항:**
- 학습 작업은 시간이 오래 걸릴 수 있습니다 (수 분 ~ 수십 분).
- `jobId`를 저장하여 나중에 상태를 조회할 수 있도록 하세요.

#### 4.5.2 학습 상태 조회 - `GET /api/v1/train/{job_id}`

**목적:** 학습 진행 상황 확인

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/train/{job_id}`
- **파라미터:**
  - `job_id`: 학습 작업 ID

**예상 응답:**
```json
{
  "jobId": "job-12345-67890",
  "status": "running",
  "progress": 0.45,
  "currentEpoch": 45,
  "totalEpochs": 100,
  "metrics": {
    "train_loss": 0.25,
    "val_loss": 0.30,
    "train_accuracy": 0.92,
    "val_accuracy": 0.88
  },
  "startedAt": "2025-01-15T10:00:00Z",
  "completedAt": null,
  "error": null,
  "finalMetrics": null,
  "modelPath": null
}
```

**상태 값:**
- `pending`: 대기 중
- `running`: 실행 중
- `completed`: 완료
- `failed`: 실패

**확인 사항:**
- ✅ `status`가 현재 상태를 정확히 반영하는지 확인
- ✅ `progress`가 0.0 ~ 1.0 사이인지 확인
- ✅ `currentEpoch`와 `totalEpochs`가 올바른지 확인
- ✅ 실행 중일 때 `metrics`가 업데이트되는지 확인
- ✅ 완료 시 `finalMetrics`와 `modelPath`가 설정되는지 확인

#### 4.5.3 학습 메트릭 조회 - `GET /api/v1/train/{job_id}/metrics`

**목적:** 학습 중인 작업의 상세 메트릭 조회

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/train/{job_id}/metrics`

**예상 응답:**
```json
{
  "jobId": "job-12345-67890",
  "metrics": {
    "train_loss": 0.25,
    "val_loss": 0.30,
    "train_accuracy": 0.92,
    "val_accuracy": 0.88
  }
}
```

#### 4.5.4 학습 작업 목록 조회 - `GET /api/v1/train`

**목적:** 모든 학습 작업의 목록 조회

**요청:**
- **메서드:** GET
- **URL:** `http://localhost:3001/api/v1/train`

**예상 응답:**
```json
[
  {
    "jobId": "job-12345-67890",
    "status": "completed",
    "progress": 1.0,
    "startedAt": "2025-01-15T10:00:00Z",
    "completedAt": "2025-01-15T10:30:00Z"
  }
]
```

#### 4.5.5 학습 결과 분석 - `POST /api/v1/train/{job_id}/analyze`

**목적:** 학습 작업의 결과를 분석하여 개선 방안 제안

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/train/{job_id}/analyze`
- **전제조건:** 학습 작업이 완료되어야 함 (`status: "completed"`)

**예상 응답:**
```json
{
  "job_id": "job-12345-67890",
  "analysis": {
    "overall_performance": "excellent",
    "metrics": {
      "test_accuracy": 0.94,
      "test_loss": 0.20
    }
  },
  "recommendations": []
}
```

#### 4.5.6 재학습 설정 제안 - `POST /api/v1/train/suggest-config`

**목적:** 학습 결과를 바탕으로 재학습 설정 제안

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/train/suggest-config`
- **Content-Type:** `application/json`

**요청 본문:**
```json
{
  "job_id": "job-12345-67890"
}
```

**예상 응답:**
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

### 4.6 6단계: 평가 API (학습 완료 후)

#### 4.6.1 모델 평가 - `POST /api/v1/evaluate`

**목적:** 모델의 성능 평가

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/evaluate`
- **Content-Type:** `application/json`
- **웹 UI:** "평가" 탭 → "목업 데이터 생성" 버튼 사용

**요청 본문 예제:**
```json
{
  "model_path": "/path/to/model.pth",
  "test_data": [
    {
      "patternType": "normal",
      "locations": [
        {
          "latitude": 37.5665,
          "longitude": 126.9780,
          "timestamp": "2025-01-15T10:00:00Z",
          "speed": 1.5,
          "heading": 90,
          "accuracy": 10,
          "altitude": 50,
          "batteryLevel": 80
        }
      ],
      "label": "normal"
    }
  ],
  "config": {}
}
```

**예상 응답:**
```json
{
  "eval_id": "eval-12345",
  "model_path": "/path/to/model.pth",
  "metrics": {
    "accuracy": 0.94,
    "precision": 0.92,
    "recall": 0.95,
    "f1_score": 0.93
  },
  "confusion_matrix": [
    [95, 5],
    [3, 97]
  ],
  "classification_report": {
    "normal": {
      "precision": 0.97,
      "recall": 0.95,
      "f1-score": 0.96
    },
    "anomaly": {
      "precision": 0.95,
      "recall": 0.97,
      "f1-score": 0.96
    }
  },
  "test_samples": 200,
  "evaluated_at": "2025-01-15T10:00:00Z"
}
```

**확인 사항:**
- ✅ `metrics`에 정확도, 정밀도, 재현율, F1 점수가 포함되어 있는지 확인
- ✅ `confusion_matrix`가 올바른 형식인지 확인
- ✅ `classification_report`가 각 클래스별로 상세 정보를 제공하는지 확인
- ✅ `test_samples`가 테스트 데이터 개수와 일치하는지 확인

#### 4.6.2 평가 결과 분석 - `POST /api/v1/evaluate/analyze`

**목적:** 평가 결과를 분석하여 개선 방안 제안

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/evaluate/analyze`
- **Content-Type:** `application/json`

**요청 본문:**
```json
{
  "evaluation_result": {
    "metrics": {
      "accuracy": 0.94,
      "precision": 0.92,
      "recall": 0.95,
      "f1_score": 0.93
    },
    "confusion_matrix": [[95, 5], [3, 97]]
  }
}
```

**예상 응답:**
```json
{
  "overall_performance": "excellent",
  "recommendations": [
    "모델 성능이 우수합니다. 현재 설정을 유지하세요."
  ]
}
```

#### 4.6.3 재학습 설정 제안 - `POST /api/v1/evaluate/suggest-config`

**목적:** 평가 결과를 바탕으로 재학습 설정 제안

**요청:**
- **메서드:** POST
- **URL:** `http://localhost:3001/api/v1/evaluate/suggest-config`
- **Content-Type:** `application/json`

**요청 본문:**
```json
{
  "evaluation_result": {
    "metrics": {
      "accuracy": 0.85,
      "precision": 0.82,
      "recall": 0.88,
      "f1_score": 0.85
    }
  }
}
```

**예상 응답:**
```json
{
  "suggestions": {
    "epochs": 150,
    "batch_size": 32,
    "learning_rate": 0.0005,
    "hidden_dim": 128,
    "num_layers": 2,
    "dropout": 0.3
  }
}
```

---

## 5. 테스트 체크리스트

### 5.1 단계별 체크리스트

#### 1단계: 헬스 체크
- [ ] GET / - 기본 정보 조회 성공
- [ ] GET /health - 상세 헬스 체크 성공
- [ ] 모든 컴포넌트가 `healthy` 상태

#### 2단계: 모델 정보 조회
- [ ] GET /api/v1/models - 모델 목록 조회 성공
- [ ] GET /api/v1/models/{model_id} - 특정 모델 조회 성공
- [ ] 기본 모델이 포함되어 있음

#### 3단계: 데이터셋 관리
- [ ] GET /api/v1/datasets - 목록 조회 성공
- [ ] POST /api/v1/datasets - 데이터셋 생성 성공
- [ ] GET /api/v1/datasets/{dataset_id} - 상세 조회 성공
- [ ] DELETE /api/v1/datasets/{dataset_id} - 삭제 성공

#### 4단계: 예측 API
- [ ] POST /api/v1/predict - 단일 예측 성공
- [ ] POST /api/v1/predict/batch - 배치 예측 성공
- [ ] 위험 점수와 레벨이 정상적으로 반환됨
- [ ] 상세 정보와 권장 사항이 포함됨

#### 5단계: 학습 API
- [ ] POST /api/v1/train - 학습 시작 성공
- [ ] GET /api/v1/train/{job_id} - 상태 조회 성공
- [ ] GET /api/v1/train/{job_id}/metrics - 메트릭 조회 성공
- [ ] 학습 완료 후 결과 확인
- [ ] POST /api/v1/train/{job_id}/analyze - 결과 분석 성공

#### 6단계: 평가 API
- [ ] POST /api/v1/evaluate - 모델 평가 성공
- [ ] POST /api/v1/evaluate/analyze - 평가 결과 분석 성공
- [ ] POST /api/v1/evaluate/suggest-config - 설정 제안 성공

### 5.2 통합 테스트 시나리오

**시나리오 1: 전체 워크플로우**
1. 헬스 체크 확인
2. 데이터셋 생성
3. 학습 작업 시작
4. 학습 상태 모니터링
5. 학습 완료 후 평가 실행
6. 평가 결과 분석
7. 예측 API 테스트

**시나리오 2: 예측 중심 테스트**
1. 헬스 체크 확인
2. 모델 정보 확인
3. 단일 예측 테스트
4. 배치 예측 테스트
5. 다양한 위치 데이터로 예측 테스트

---

## 6. 문제 해결 가이드

### 6.1 일반적인 오류 및 해결 방법

#### 오류: 500 Internal Server Error

**원인:**
- 서비스 내부 오류
- 모델 파일 누락
- 저장소 접근 불가

**해결 방법:**
1. 서비스 로그 확인
2. 모델 파일 경로 확인
3. 저장소 권한 확인

#### 오류: 422 Unprocessable Entity

**원인:**
- 요청 데이터 형식 오류
- 필수 필드 누락
- 데이터 타입 불일치

**해결 방법:**
1. 요청 본문 형식 확인
2. 필수 필드 포함 여부 확인
3. 데이터 타입 확인 (예: `batteryLevel`은 정수)

#### 오류: 404 Not Found

**원인:**
- 엔드포인트 경로 오류
- 리소스가 존재하지 않음

**해결 방법:**
1. API 경로 확인
2. 리소스 ID 확인

#### 오류: Connection Refused

**원인:**
- AI 서비스가 실행되지 않음
- 포트가 잘못됨

**해결 방법:**
1. AI 서비스 실행 확인
2. 포트 번호 확인 (기본: 3001)

### 6.2 디버깅 팁

#### 로그 확인
- AI 서비스 콘솔에서 상세 로그 확인
- Next.js 서버 콘솔에서 프록시 로그 확인

#### 요청/응답 확인
- 브라우저 개발자 도구의 Network 탭 사용
- curl의 `-v` 옵션으로 상세 정보 확인

#### 데이터 검증
- 요청 데이터가 올바른 형식인지 확인
- 필수 필드가 모두 포함되어 있는지 확인

### 6.3 로그 확인 방법

**AI 서비스 로그:**
```bash
# AI 서비스 실행 시 콘솔에 로그가 출력됩니다
# 구조화된 로그 형식으로 출력됩니다
```

**Next.js 프록시 로그:**
- Next.js 개발 서버 콘솔에서 `[AI Service Proxy]`로 시작하는 로그 확인
- 422 오류 시 `[AI Service Proxy] 422 Validation Error Details:` 로그 확인

---

## 7. 부록

### 7.1 API 엔드포인트 목록

#### 헬스 체크
- `GET /` - 기본 정보 조회
- `GET /health` - 상세 헬스 체크

#### 모델 관리
- `GET /api/v1/models` - 모델 목록 조회
- `GET /api/v1/models/{model_id}` - 특정 모델 조회
- `DELETE /api/v1/models/{model_id}` - 모델 삭제

#### 데이터셋 관리
- `GET /api/v1/datasets` - 데이터셋 목록 조회
- `POST /api/v1/datasets` - 데이터셋 생성
- `GET /api/v1/datasets/{dataset_id}` - 데이터셋 상세 조회
- `DELETE /api/v1/datasets/{dataset_id}` - 데이터셋 삭제
- `GET /api/v1/datasets/{dataset_id}/samples` - 샘플 데이터 조회

#### 예측
- `POST /api/v1/predict` - 단일 예측
- `POST /api/v1/predict/batch` - 배치 예측

#### 학습
- `POST /api/v1/train` - 학습 시작
- `GET /api/v1/train` - 학습 작업 목록
- `GET /api/v1/train/{job_id}` - 학습 상태 조회
- `GET /api/v1/train/{job_id}/metrics` - 학습 메트릭 조회
- `POST /api/v1/train/{job_id}/analyze` - 학습 결과 분석
- `POST /api/v1/train/suggest-config` - 재학습 설정 제안

#### 평가
- `POST /api/v1/evaluate` - 모델 평가
- `POST /api/v1/evaluate/analyze` - 평가 결과 분석
- `POST /api/v1/evaluate/suggest-config` - 재학습 설정 제안

### 7.2 요청/응답 스키마 참조

상세 스키마는 다음 파일을 참조하세요:
- `carelink/carelink-ai-service/app/api/v1/predict.py`
- `carelink/carelink-ai-service/app/api/v1/train.py`
- `carelink/carelink-ai-service/app/api/v1/evaluate.py`
- `carelink/carelink-ai-service/app/api/v1/datasets.py`
- `carelink/carelink-ai-service/app/api/v1/models.py`

### 7.3 Mock 데이터 생성 가이드

웹 UI에서 "목업 데이터 생성" 버튼을 사용하거나, 다음 함수를 사용할 수 있습니다:

**JavaScript/TypeScript:**
```typescript
import {
  generatePredictRequest,
  generateBatchPredictRequest,
  generateTrainRequest,
  generateDatasetRequest,
  generateEvaluateRequest
} from '@/lib/ai/mock-data';

// 예측 요청 데이터 생성
const predictData = generatePredictRequest();

// 배치 예측 요청 데이터 생성
const batchData = generateBatchPredictRequest();

// 학습 요청 데이터 생성
const trainData = generateTrainRequest();
```

**Python:**
```python
# Python에서 직접 생성하거나 API 문서를 참조하세요
```

---

## 📝 변경 이력

| 버전 | 날짜 | 변경 내용 | 작성자 |
|------|------|----------|--------|
| 1.0 | 2025-01-15 | 초기 작성 | - |

---

## 📞 문의

문제가 발생하거나 추가 도움이 필요한 경우:
- 이슈 트래커에 등록
- 개발팀에 문의

---

**마지막 업데이트:** 2025년 1월 15일

