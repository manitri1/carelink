# ML 모델 관리 시스템 개정 가이드

**문서 버전:** 1.0.0  
**작성일:** 2025년 11월  
**참조 문서:** [ML_model_management.md](./ML_model_management.md)

---

## 📋 목차

1. [개정 개요](#1-개정-개요)
2. [Phase 1: 데이터 계층화 및 IndexedDB 마이그레이션](#2-phase-1-데이터-계층화-및-indexeddb-마이그레이션)
3. [Phase 2: Carelink API 연동](#3-phase-2-carelink-api-연동)
4. [Phase 3: 모델 관리 기능](#4-phase-3-모델-관리-기능)
5. [Phase 4: 고급 기능](#5-phase-4-고급-기능)
6. [파일 구조 변경 사항](#6-파일-구조-변경-사항)
7. [데이터 마이그레이션 가이드](#7-데이터-마이그레이션-가이드)
8. [테스트 가이드](#8-테스트-가이드)
9. [배포 가이드](#9-배포-가이드)

---

## 1. 개정 개요

### 1.1 개정 목표

현재 ML 모델 학습 시스템을 다음과 같이 개선합니다:

1. **데이터 저장소 개선**: localStorage → IndexedDB + localStorage (계층화)
2. **Carelink API 연동**: 데이터셋/모델 업로드 및 동기화
3. **모델 관리 기능**: 공용/개인 모델 관리, 버전 관리
4. **사용성 개선**: 검색, 필터링, 통계 대시보드

### 1.1.1 Carelink AI Service 구현 상태

**백엔드 서비스**: `carelink-ai-service` (FastAPI)

**구현 완료된 API**:
- ✅ **모델 학습 API** (`/api/v1/train`)
  - POST `/api/v1/train` - 학습 시작
  - GET `/api/v1/train/{job_id}` - 학습 상태 조회
  - GET `/api/v1/train/{job_id}/metrics` - 학습 메트릭 조회
  - GET `/api/v1/train` - 학습 작업 목록 조회
- ✅ **예측 API** (`/api/v1/predict`)
  - POST `/api/v1/predict` - 실시간 위험 점수 예측
- ✅ **모델 정보 API** (`/api/v1/models`)
  - GET `/api/v1/models` - 모델 목록 조회

**참조 문서**: `carelink-ai-service/doc/CARELINK_API_SPECIFICATION.md`

### 1.2 개정 범위

#### 영향받는 주요 파일
- `src/features/ml-training/store/datasetStore.ts`
- `src/features/ml-training/store/modelStore.ts`
- `src/features/ml-training/store/evaluationStore.ts`
- `src/features/ml-training/lib/training-client.ts`
- `src/features/ml-training/lib/predictor.ts`
- `src/features/ml-training/types.ts`

#### 새로 생성할 파일
- `src/features/ml-training/lib/indexeddb.ts` - IndexedDB 관리
- `src/features/ml-training/lib/carelink-client.ts` - Carelink API 클라이언트
- `src/features/ml-training/lib/model-uploader.ts` - 모델 업로드 유틸리티
- `src/features/ml-training/lib/data-compressor.ts` - 데이터 압축 유틸리티
- `src/features/ml-training/components/ModelManager.tsx` - 모델 관리 UI
- `src/features/ml-training/components/ModelSearch.tsx` - 모델 검색 UI

### 1.3 개정 단계

```
Phase 1: 데이터 계층화 및 IndexedDB 마이그레이션 (1-2주)
  ↓
Phase 2: Carelink API 연동 (2-3주)
  ↓
Phase 3: 모델 관리 기능 (2-3주)
  ↓
Phase 4: 고급 기능 (3-4주)
```

---

## 2. Phase 1: 데이터 계층화 및 IndexedDB 마이그레이션

### 2.1 목표

- localStorage 용량 문제 해결
- Metadata와 Full Data 분리
- IndexedDB로 대용량 데이터 마이그레이션

### 2.2 작업 단계

#### Step 1: IndexedDB 유틸리티 생성

**파일**: `src/features/ml-training/lib/indexeddb.ts`

**작업 내용**:
1. `idb` 라이브러리 설치 및 설정
2. IndexedDB 스키마 정의
3. 데이터 저장/조회/삭제 함수 구현
4. 마이그레이션 로직 구현

**주요 함수**:
- `initIndexedDB()`: IndexedDB 초기화
- `saveDatasetFullData()`: 데이터셋 전체 데이터 저장
- `loadDatasetFullData()`: 데이터셋 전체 데이터 로드
- `saveModelFullData()`: 모델 전체 데이터 저장
- `loadModelFullData()`: 모델 전체 데이터 로드
- `migrateFromLocalStorage()`: localStorage에서 IndexedDB로 마이그레이션

#### Step 2: 타입 정의 업데이트

**파일**: `src/features/ml-training/types.ts`

**작업 내용**:
1. `MLDatasetMetadata` 인터페이스 추가 (기존 `MLDataset`에서 분리)
2. `MLModelMetadata` 인터페이스 추가 (기존 `MLModel`에서 분리)
3. `EvaluationMetadata` 인터페이스 추가
4. Carelink 동기화 정보 필드 추가

**변경 사항**:
```typescript
// 기존
interface MLDataset {
  id: string;
  name: string;
  sequences: { train: Sequence[]; validation: Sequence[]; test: Sequence[] };
  // ... 기타 필드
}

// 변경 후
interface MLDatasetMetadata {
  id: string;
  name: string;
  // sequences 제거 (IndexedDB에 저장)
  // ... 기타 메타데이터 필드
  carelink?: {
    datasetId?: string;
    jobId?: string;
    modelId?: string;
    uploadedAt?: Date;
    lastSyncedAt?: Date;
    syncStatus: 'local' | 'uploaded' | 'synced' | 'conflict';
  };
}

interface MLDatasetFullData {
  sequences: {
    train: Sequence[];
    validation: Sequence[];
    test: Sequence[];
  };
}
```

#### Step 3: Store 수정

**파일**: `src/features/ml-training/store/datasetStore.ts`

**작업 내용**:
1. Zustand persist 설정 변경 (metadata만 저장)
2. IndexedDB 연동 함수 추가
3. 데이터 로드 시 IndexedDB에서 full data 가져오기
4. 데이터 저장 시 metadata는 localStorage, full data는 IndexedDB에 저장

**주요 변경 사항**:
- `addDataset()`: metadata와 full data 분리 저장
- `getDataset()`: metadata는 store에서, full data는 IndexedDB에서 로드
- `updateDataset()`: metadata와 full data 분리 업데이트
- `deleteDataset()`: metadata와 full data 모두 삭제

**파일**: `src/features/ml-training/store/modelStore.ts`

**작업 내용**:
1. 동일한 방식으로 모델 데이터 계층화
2. `trainingHistory`는 IndexedDB에 저장
3. 메타데이터만 localStorage에 저장

**파일**: `src/features/ml-training/store/evaluationStore.ts`

**작업 내용**:
1. 평가 결과도 동일하게 계층화
2. 예측 결과 배열은 IndexedDB에 저장

#### Step 4: 마이그레이션 스크립트 작성

**파일**: `src/features/ml-training/lib/migration.ts`

**작업 내용**:
1. 기존 localStorage 데이터 백업
2. 데이터 분리 (metadata vs full data)
3. IndexedDB에 full data 저장
4. localStorage에 metadata만 저장
5. 마이그레이션 완료 플래그 설정

**마이그레이션 실행 시점**:
- 앱 초기화 시 자동 실행
- 사용자에게 마이그레이션 진행 여부 확인
- 마이그레이션 진행률 표시

#### Step 5: UI 컴포넌트 업데이트

**작업 내용**:
1. 데이터 로드 시 로딩 상태 표시
2. 마이그레이션 진행률 표시
3. 에러 처리 및 사용자 알림

**구현 상태**: ⚠️ 추후 구현 필요
- 마이그레이션 UI 컴포넌트는 별도로 구현 필요
- 앱 초기화 시 마이그레이션 실행 로직 추가 필요

### 2.3 구현 완료 상태

#### ✅ 완료된 작업

1. **package.json 업데이트**
   - `idb` 패키지 추가 완료

2. **타입 정의 업데이트** (`src/features/ml-training/types.ts`)
   - `MLDatasetMetadata`, `MLDatasetFullData` 타입 추가
   - `MLModelMetadata`, `MLModelFullData` 타입 추가
   - `EvaluationMetadata`, `EvaluationFullData` 타입 추가
   - `CarelinkSyncInfo` 타입 추가
   - 기존 타입 유지 (호환성)

3. **IndexedDB 유틸리티 생성** (`src/features/ml-training/lib/indexeddb.ts`)
   - IndexedDB 초기화 함수
   - 데이터셋/모델/평가 결과 Full Data 저장/조회/삭제 함수
   - 스토리지 크기 추정 함수

4. **마이그레이션 스크립트 생성** (`src/features/ml-training/lib/migration.ts`)
   - 기존 localStorage 데이터 마이그레이션
   - 진행률 콜백 지원
   - 롤백 기능

5. **Store 수정**
   - `mlDatasetStore.ts`: 데이터 계층화 적용, 비동기 함수로 변경
   - `modelStore.ts`: 데이터 계층화 적용, 비동기 함수로 변경
   - `evaluationStore.ts`: 데이터 계층화 적용, 비동기 함수로 변경

#### ⚠️ 주의사항

- Store의 `getDataset()`, `getModel()`, `getEvaluation()` 함수가 이제 비동기 함수입니다.
- 기존 코드에서 이 함수들을 사용하는 곳은 `await`를 추가해야 합니다.
- `addDataset()`, `addModel()`, `addEvaluation()` 함수도 비동기로 변경되었습니다.

### 2.4 검증 사항

- [ ] 기존 데이터가 정상적으로 마이그레이션되는가?
- [ ] Metadata와 Full Data가 올바르게 분리되는가?
- [ ] 데이터 로드 시 성능이 개선되는가?
- [ ] localStorage 용량이 감소하는가?
- [ ] 기존 코드에서 Store 함수 호출 시 `await` 추가 확인

### 2.5 사용 방법

#### 마이그레이션 실행

앱 초기화 시 마이그레이션을 실행하려면 다음 코드를 추가하세요:

```typescript
import { runMigration, isMigrationCompleted } from '@/features/ml-training/lib/migration';

// 앱 초기화 시
if (!isMigrationCompleted()) {
  await runMigration((progress) => {
    console.log(`마이그레이션 진행률: ${progress.percentage}%`);
    // UI에 진행률 표시
  });
}
```

#### Store 사용 시 주의사항

기존 코드에서 Store 함수를 사용하는 경우, 비동기 함수로 변경되었으므로 `await`를 추가해야 합니다:

```typescript
// 기존 코드 (동기)
const dataset = useMLDatasetStore.getState().getDataset(id);

// 변경 후 (비동기)
const dataset = await useMLDatasetStore.getState().getDataset(id);
```

#### 데이터 추가/수정/삭제

```typescript
// 데이터셋 추가
await useMLDatasetStore.getState().addDataset(dataset);

// 데이터셋 조회 (Full Data 포함)
const fullDataset = await useMLDatasetStore.getState().getDataset(id);

// 데이터셋 Metadata만 조회
const metadata = useMLDatasetStore.getState().datasets.find(d => d.id === id);

// Full Data만 조회
const fullData = await useMLDatasetStore.getState().loadDatasetFullData(id);
```

---

## 3. Phase 2: Carelink API 연동

### 3.1 목표

- Carelink API 클라이언트 구현
- 데이터셋 업로드/다운로드 기능
- 모델 정보 동기화
- 학습 작업 추적

### 3.2 작업 단계

#### Step 1: Carelink API 클라이언트 생성

**파일**: `src/features/ml-training/lib/carelink-client.ts`

**작업 내용**:
1. axios 기반 API 클라이언트 생성
2. 인증 처리 (API Key)
3. 에러 처리 및 재시도 로직
4. 요청/응답 인터셉터 설정

**주요 함수**:
- `uploadDataset()`: 데이터셋 업로드
- `downloadDataset()`: 데이터셋 다운로드
- `getDatasetList()`: 데이터셋 목록 조회
- `uploadModel()`: 모델 업로드
- `getModelList()`: 모델 목록 조회
- `startTraining()`: 모델 학습 시작
- `getTrainingStatus()`: 학습 상태 조회
- `getTrainingMetrics()`: 학습 메트릭 조회
- `listTrainingJobs()`: 학습 작업 목록 조회
- `syncModelInfo()`: 모델 정보 동기화

**Carelink AI Service API 엔드포인트** (구현 완료):

1. **POST `/api/v1/train`** - 모델 학습 시작
   - 요청: 학습 데이터셋, 하이퍼파라미터 (epochs, batchSize, learningRate 등)
   - 응답: `{ success: boolean, jobId: string, message: string }`
   - 비동기 처리: 백그라운드에서 학습 실행

2. **GET `/api/v1/train/{job_id}`** - 학습 작업 상태 조회
   - 응답: `{ jobId, status, progress, currentEpoch, totalEpochs, metrics, startedAt, completedAt, error, finalMetrics, modelPath }`
   - 상태: `running` / `completed` / `failed`

3. **GET `/api/v1/train/{job_id}/metrics`** - 학습 메트릭 조회
   - 응답: `{ jobId, metrics: { train_loss, val_loss, train_accuracy, val_accuracy } }`
   - 에폭별 메트릭 배열 반환

4. **GET `/api/v1/train`** - 학습 작업 목록 조회
   - 응답: `[{ jobId, status, progress, startedAt, completedAt }]`

**API 명세서**: `carelink-ai-service/doc/CARELINK_API_SPECIFICATION.md` 참조

#### Step 2: 데이터 압축 유틸리티 생성

**파일**: `src/features/ml-training/lib/data-compressor.ts`

**작업 내용**:
1. `lz-string` 라이브러리 설치
2. 데이터 압축/해제 함수 구현
3. 시퀀스 최적화 함수 구현

**주요 함수**:
- `compressData()`: 데이터 압축
- `decompressData()`: 데이터 압축 해제
- `optimizeSequence()`: 시퀀스 최적화
- `prepareDatasetForCarelink()`: Carelink 형식으로 변환

#### Step 3: 데이터셋 업로드 기능 구현

**파일**: `src/features/ml-training/store/datasetStore.ts`

**작업 내용**:
1. `uploadDatasetToCarelink()` 함수 추가
2. 업로드 진행률 추적
3. 동기화 상태 업데이트
4. 에러 처리

**UI 컴포넌트**: `src/features/ml-training/components/DatasetUploadButton.tsx`

**작업 내용**:
1. 업로드 버튼 컴포넌트
2. 업로드 진행률 표시
3. 성공/실패 알림

#### Step 4: 모델 정보 동기화

**파일**: `src/features/ml-training/store/modelStore.ts`

**작업 내용**:
1. `syncModelWithCarelink()` 함수 추가
2. Carelink 모델 정보 조회 및 매칭
3. 로컬 모델 정보 업데이트
4. 동기화 상태 관리

**UI 컴포넌트**: `src/features/ml-training/components/ModelSyncButton.tsx`

**작업 내용**:
1. 동기화 버튼
2. 동기화 상태 표시
3. 충돌 해결 UI

#### Step 5: 학습 작업 추적

**파일**: `src/features/ml-training/lib/training-client.ts`

**작업 내용**:
1. 학습 작업 시작 (`POST /api/v1/train`)
2. 학습 작업 상태 주기적 조회 (`GET /api/v1/train/{job_id}`)
3. 학습 메트릭 실시간 조회 (`GET /api/v1/train/{job_id}/metrics`)
4. 로컬 모델 상태 자동 업데이트
5. 실시간 업데이트 (Polling 또는 SSE)

**주요 함수**:
- `startTraining()`: Carelink AI Service에 학습 요청
- `pollTrainingStatus()`: 학습 상태 주기적 조회 (Polling)
- `getTrainingMetrics()`: 학습 메트릭 조회
- `onTrainingComplete()`: 학습 완료 시 콜백 처리

**UI 컴포넌트**: `src/features/ml-training/components/TrainingStatusMonitor.tsx`

**작업 내용**:
1. 학습 상태 모니터링 컴포넌트
2. 실시간 진행률 표시 (progress, currentEpoch/totalEpochs)
3. Loss/Accuracy 그래프 실시간 업데이트
4. 완료/실패 알림
5. 학습 완료 시 모델 자동 저장

**학습 요청 예시**:
```typescript
const response = await startTraining({
  modelName: "Anomaly Detection Model v1.0",
  dataset: [...], // 데이터셋 배열
  epochs: 100,
  batchSize: 32,
  learningRate: 0.001,
  hiddenDim: 128,
  numLayers: 2,
  dropout: 0.2,
  trainRatio: 0.7,
  valRatio: 0.15,
  testRatio: 0.15
}, apiEndpoint, apiKey);

const jobId = response.jobId;
// Polling으로 상태 조회
setInterval(async () => {
  const status = await getTrainingStatus(jobId, apiEndpoint, apiKey);
  updateUI(status);
}, 2000);
```

### 3.3 Carelink AI Service 구현 상태

#### ✅ 구현 완료된 API

1. **모델 학습 API** (`carelink-ai-service/app/api/v1/train.py`)
   - POST `/api/v1/train` - 학습 시작 ✅
   - GET `/api/v1/train/{job_id}` - 학습 상태 조회 ✅
   - GET `/api/v1/train/{job_id}/metrics` - 학습 메트릭 조회 ✅
   - GET `/api/v1/train` - 학습 작업 목록 조회 ✅

2. **학습 서비스** (`carelink-ai-service/app/services/training.py`)
   - LSTM 모델 학습 로직 ✅
   - 데이터셋 준비 및 분할 ✅
   - 학습 루프 (에폭별 메트릭 추적) ✅
   - 조기 종료 (Early Stopping) ✅
   - 학습률 스케줄링 ✅
   - 모델 저장 및 테스트 평가 ✅

3. **API 명세서** (`carelink-ai-service/doc/CARELINK_API_SPECIFICATION.md`)
   - 학습 API 섹션 추가 ✅
   - 요청/응답 형식 명세 ✅

#### ⚠️ 향후 구현 필요

1. **데이터셋 업로드/다운로드 API**
   - POST `/api/v1/datasets` - 데이터셋 업로드
   - GET `/api/v1/datasets` - 데이터셋 목록 조회
   - GET `/api/v1/datasets/{dataset_id}` - 데이터셋 다운로드

2. **모델 업로드/다운로드 API**
   - POST `/api/v1/models/upload` - 모델 업로드
   - GET `/api/v1/models` - 모델 목록 조회 (기존 구현됨)
   - GET `/api/v1/models/{model_id}/download` - 모델 다운로드

3. **모델 평가 API**
   - POST `/api/v1/evaluate` - 모델 평가 실행
   - GET `/api/v1/evaluate/{eval_id}` - 평가 결과 조회

### 3.4 검증 사항

- [x] 학습 작업이 정상적으로 시작되는가? ✅
- [x] 학습 작업 상태가 실시간으로 조회되는가? ✅
- [x] 학습 메트릭이 정상적으로 수집되는가? ✅
- [ ] 데이터셋이 정상적으로 업로드되는가? (향후 구현)
- [ ] 모델 정보가 올바르게 동기화되는가? (향후 구현)
- [ ] 에러가 발생했을 때 적절히 처리되는가? ✅

---

## 4. Phase 3: 모델 관리 기능

### 4.1 목표

- 모델 업로드 기능
- 공용/개인 모델 관리
- 모델 검색 및 필터링
- 모델 버전 관리

### 4.2 작업 단계

#### Step 1: 모델 업로드 유틸리티 생성

**파일**: `src/features/ml-training/lib/model-uploader.ts`

**작업 내용**:
1. 모델 메타데이터 추출
2. 모델 파일 준비 (가중치, 설정 등)
3. Carelink 형식으로 변환
4. 업로드 진행률 추적

**주요 함수**:
- `prepareModelForUpload()`: 모델 업로드 준비
- `uploadModelToCarelink()`: 모델 업로드
- `extractModelMetadata()`: 모델 메타데이터 추출

#### Step 2: 모델 관리 Store 확장

**파일**: `src/features/ml-training/store/modelStore.ts`

**작업 내용**:
1. 모델 공개 설정 관리 함수 추가
2. 모델 검색 및 필터링 함수 추가
3. 모델 버전 관리 함수 추가
4. 모델 다운로드 함수 추가

**주요 함수**:
- `setModelVisibility()`: 모델 공개 설정 변경
- `searchModels()`: 모델 검색
- `filterModels()`: 모델 필터링
- `createModelVersion()`: 모델 버전 생성
- `downloadModel()`: 모델 다운로드

#### Step 3: 모델 관리 UI 컴포넌트 생성

**파일**: `src/features/ml-training/components/ModelManager.tsx`

**작업 내용**:
1. 모델 목록 표시
2. 모델 카드 컴포넌트
3. 모델 상세 정보 표시
4. 모델 업로드 버튼
5. 공개 설정 변경 UI

**파일**: `src/features/ml-training/components/ModelSearch.tsx`

**작업 내용**:
1. 검색 바 컴포넌트
2. 필터 사이드바
3. 정렬 옵션
4. 검색 결과 표시

**파일**: `src/features/ml-training/components/ModelUploadDialog.tsx`

**작업 내용**:
1. 모델 업로드 다이얼로그
2. 업로드 폼 (이름, 설명, 태그 등)
3. 공개 설정 선택
4. 업로드 진행률 표시

#### Step 4: 모델 버전 관리 UI

**파일**: `src/features/ml-training/components/ModelVersionManager.tsx`

**작업 내용**:
1. 버전 목록 표시
2. 버전 비교 기능
3. 버전 다운로드
4. 버전 생성 UI

#### Step 5: 모델 상세 페이지 생성

**파일**: `src/app/ml-training/models/[modelId]/page.tsx`

**작업 내용**:
1. 모델 상세 정보 표시
2. 성능 지표 시각화
3. 버전 관리 섹션
4. 사용 통계 표시
5. 리뷰 및 피드백 섹션

### 4.3 구현 완료 상태

#### ✅ 완료된 작업

1. **모델 업로드 유틸리티 생성** (`src/features/ml-training/lib/model-uploader.ts`)
   - `prepareModelForUpload()`: 모델 업로드 준비 함수
   - `uploadModelToCarelink()`: 모델 업로드 실행 함수
   - `extractModelMetadata()`: 모델 메타데이터 추출 함수
   - 업로드 진행률 추적 기능

2. **타입 정의 확장** (`src/features/ml-training/types.ts`)
   - `ModelVisibility` 타입 추가
   - `ModelSearchFilters` 인터페이스 추가
   - `ModelSortOption` 타입 추가
   - `ModelVersion` 인터페이스 추가

3. **모델 관리 Store 확장** (`src/features/ml-training/store/modelStore.ts`)
   - `setModelVisibility()`: 모델 공개 설정 변경
   - `searchModels()`: 모델 검색 (비동기)
   - `filterModels()`: 모델 필터링
   - `createModelVersion()`: 모델 버전 생성
   - `downloadModel()`: 모델 다운로드
   - `getModelVersions()`: 모델 버전 목록 조회

4. **모델 관리 UI 컴포넌트 생성**
   - `ModelSearch.tsx`: 모델 검색 및 필터링 UI
   - `ModelUploadDialog.tsx`: 모델 업로드 다이얼로그
   - `ModelManager.tsx`: 모델 관리 메인 컴포넌트
   - `ModelVersionManager.tsx`: 모델 버전 관리 UI

5. **모델 상세 페이지 생성** (`src/app/ml-training/models/[modelId]/page.tsx`)
   - 모델 상세 정보 표시
   - 성능 지표 시각화
   - 버전 관리 섹션
   - 업로드/다운로드 기능

#### ⚠️ 주의사항

- `searchModels()` 함수는 비동기 함수입니다. `await`를 사용해야 합니다.
- 모델 업로드는 현재 모의 API를 사용합니다. 실제 Carelink API 연동 시 `model-uploader.ts`의 주석 처리된 코드를 활성화해야 합니다.
- 모델 버전 관리는 같은 이름의 모델들을 버전으로 인식합니다.

### 4.4 검증 사항

- [ ] 모델이 정상적으로 업로드되는가?
- [ ] 공개 설정이 올바르게 변경되는가?
- [ ] 모델 검색 및 필터링이 정상 작동하는가?
- [ ] 모델 버전 관리가 올바르게 동작하는가?
- [ ] 모델 다운로드가 정상 작동하는가?

### 4.5 사용 방법

#### 모델 업로드

```typescript
import { uploadModelToCarelink } from '@/features/ml-training/lib/model-uploader';
import { useModelStore } from '@/features/ml-training/store/modelStore';

const model = await useModelStore.getState().getModel(modelId);
if (model) {
  await uploadModelToCarelink(
    model,
    {
      visibility: 'public',
      description: '모델 설명',
      tags: ['anomaly-detection'],
      license: 'MIT',
    },
    apiEndpoint,
    apiKey,
    (progress) => {
      console.log(`업로드 진행률: ${progress.percentage}%`);
    }
  );
}
```

#### 모델 검색

```typescript
const results = await useModelStore.getState().searchModels(
  '검색어',
  {
    status: ['completed'],
    performance: {
      accuracy: { min: 0.9 },
    },
  },
  'accuracy',
  'desc'
);
```

#### 모델 버전 생성

```typescript
const newModel = await useModelStore.getState().createModelVersion(
  modelId,
  '1.1.0',
  ['성능 개선', '버그 수정']
);
```

---

## 5. Phase 4: 고급 기능

### 5.1 목표

- 데이터 압축 및 최적화
- 자동 정리 및 아카이빙
- 통계 대시보드
- 실시간 동기화

### 5.2 작업 단계

#### Step 1: 데이터 압축 적용

**파일**: `src/features/ml-training/lib/data-compressor.ts` (확장)

**작업 내용**:
1. 저장 시 자동 압축
2. 로드 시 자동 해제
3. 압축률 모니터링

**적용 위치**:
- IndexedDB 저장 시
- Carelink 업로드 시

#### Step 2: 자동 정리 기능

**파일**: `src/features/ml-training/lib/auto-cleanup.ts`

**작업 내용**:
1. 오래된 데이터 자동 아카이빙
2. 사용 빈도 기반 정리
3. Carelink 업로드 후 로컬 제거 옵션

**주요 함수**:
- `archiveOldData()`: 오래된 데이터 아카이빙
- `cleanupByUsage()`: 사용 빈도 기반 정리
- `removeAfterUpload()`: 업로드 후 로컬 제거

#### Step 3: 통계 대시보드

**파일**: `src/features/ml-training/components/StatisticsDashboard.tsx`

**작업 내용**:
1. 저장소 사용량 표시
2. 데이터 분포 시각화
3. Carelink 동기화 상태 표시
4. 모델 사용 통계

**파일**: `src/app/ml-training/statistics/page.tsx`

**작업 내용**:
1. 통계 대시보드 페이지
2. 차트 및 그래프
3. 필터링 옵션

#### Step 4: 실시간 동기화

**파일**: `src/features/ml-training/lib/realtime-sync.ts`

**작업 내용**:
1. Polling 기반 동기화
2. SSE 기반 실시간 업데이트 (선택)
3. 충돌 해결 로직

**주요 함수**:
- `startPollingSync()`: Polling 시작
- `stopPollingSync()`: Polling 중지
- `subscribeToUpdates()`: SSE 구독
- `resolveConflict()`: 충돌 해결

#### Step 5: 데이터 내보내기/가져오기

**파일**: `src/features/ml-training/lib/data-export.ts`

**작업 내용**:
1. JSON 형식 내보내기
2. Carelink 형식 내보내기
3. 파일 가져오기
4. Carelink에서 가져오기

**주요 함수**:
- `exportToJSON()`: JSON 내보내기
- `exportToCarelinkFormat()`: Carelink 형식 내보내기
- `importFromFile()`: 파일 가져오기
- `importFromCarelink()`: Carelink에서 가져오기

### 5.3 구현 완료 상태

#### ✅ 완료된 작업

1. **데이터 압축 유틸리티 생성** (`src/features/ml-training/lib/data-compressor.ts`)
   - `compressData()` / `decompressData()`: 데이터 압축/해제
   - `optimizeSequence()` / `restoreSequence()`: 시퀀스 최적화
   - `prepareDatasetForCarelink()`: Carelink 형식 변환
   - `saveCompressedData()` / `loadCompressedData()`: IndexedDB 압축 저장/로드
   - 압축 통계 계산 기능

2. **자동 정리 기능 구현** (`src/features/ml-training/lib/auto-cleanup.ts`)
   - `archiveOldData()`: 오래된 데이터 아카이빙
   - `cleanupByUsage()`: 사용 빈도 기반 정리
   - `removeAfterUpload()`: 업로드 후 로컬 제거
   - `runAutoCleanup()`: 통합 자동 정리
   - `trackUsage()`: 사용 빈도 추적
   - `getUsageStats()`: 사용 통계 조회

3. **통계 대시보드 컴포넌트 생성** (`src/features/ml-training/components/StatisticsDashboard.tsx`)
   - 저장소 사용량 표시 (localStorage, IndexedDB)
   - Carelink 동기화 상태 표시
   - 데이터 분포 시각화 (Pie Chart, Bar Chart)
   - 데이터셋/모델 상태 분포

4. **통계 대시보드 페이지 생성** (`src/app/ml-training/statistics/page.tsx`)
   - 통계 대시보드 페이지
   - MLTrainingTabs 통합

5. **실시간 동기화 구현** (`src/features/ml-training/lib/realtime-sync.ts`)
   - `startPollingSync()` / `stopPollingSync()`: Polling 기반 동기화
   - `subscribeToUpdates()` / `unsubscribeFromUpdates()`: SSE 기반 실시간 업데이트
   - `resolveConflict()`: 충돌 해결
   - `getSyncStatus()`: 동기화 상태 조회

6. **데이터 내보내기/가져오기 구현** (`src/features/ml-training/lib/data-export.ts`)
   - `exportToJSON()`: JSON 형식 내보내기
   - `exportToCarelinkFormat()`: Carelink 형식 내보내기
   - `exportAllToJSONFile()`: 전체 데이터 파일로 내보내기
   - `exportSelected()`: 선택한 데이터만 내보내기
   - `importFromFile()`: 파일에서 가져오기
   - `importFromCarelink()`: Carelink에서 가져오기 (구조만 준비)

#### ⚠️ 주의사항

- 데이터 압축은 선택적으로 적용할 수 있습니다. IndexedDB 저장 시 자동 압축을 원하면 `indexeddb.ts`를 수정해야 합니다.
- 자동 정리는 수동으로 실행해야 합니다. 자동 실행을 원하면 앱 초기화 시 스케줄러를 설정해야 합니다.
- 실시간 동기화는 현재 모의 구현입니다. 실제 Carelink API 연동 시 주석 처리된 코드를 활성화해야 합니다.
- 통계 대시보드의 IndexedDB 사용량은 실제 크기 측정이 복잡하여 개수만 표시합니다.

### 5.4 검증 사항

- [ ] 데이터 압축이 정상 작동하는가?
- [ ] 자동 정리가 올바르게 동작하는가?
- [ ] 통계 대시보드가 정확한 정보를 표시하는가?
- [ ] 실시간 동기화가 정상 작동하는가?
- [ ] 데이터 내보내기/가져오기가 정상 작동하는가?

### 5.5 사용 방법

#### 데이터 압축 사용

```typescript
import { compressData, decompressData } from '@/features/ml-training/lib/data-compressor';

// 압축
const compressed = compressData(data);

// 해제
const decompressed = decompressData<T>(compressed);
```

#### 자동 정리 실행

```typescript
import { runAutoCleanup, trackUsage } from '@/features/ml-training/lib/auto-cleanup';

// 사용 빈도 추적
trackUsage('model', modelId);

// 자동 정리 실행
const result = await runAutoCleanup({
  archiveDays: 30,
  removeAfterUpload: true,
  minUsageCount: 5,
});
console.log(`정리 완료: ${result.total}개 항목`);
```

#### 실시간 동기화 시작

```typescript
import { startPollingSync, stopPollingSync } from '@/features/ml-training/lib/realtime-sync';

// 동기화 시작 (5초마다)
startPollingSync(apiEndpoint, apiKey, 5000);

// 동기화 중지
stopPollingSync();
```

#### 데이터 내보내기

```typescript
import { exportAllToJSONFile, exportSelected } from '@/features/ml-training/lib/data-export';

// 전체 데이터 내보내기
await exportAllToJSONFile({ includeFullData: true });

// 선택한 데이터만 내보내기
const blob = await exportSelected(
  ['dataset-1', 'dataset-2'],
  ['model-1'],
  ['eval-1'],
  { includeFullData: true }
);
await exportToFile(blob, 'selected-data.json');
```

#### 데이터 가져오기

```typescript
import { importFromFile } from '@/features/ml-training/lib/data-export';

const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = '.json';
fileInput.onchange = async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) {
    const result = await importFromFile(file);
    console.log(`가져오기 완료: ${result.datasets}개 데이터셋, ${result.models}개 모델`);
  }
};
```

### 5.6 추가 구현 완료

#### ✅ 완료된 추가 작업

1. **IndexedDB 압축 저장 자동 적용** (`src/features/ml-training/lib/indexeddb.ts`)
   - `ENABLE_COMPRESSION` 플래그로 압축 활성화/비활성화
   - 저장 시 자동 압축, 로드 시 자동 해제
   - 기존 데이터와의 호환성 유지 (압축 여부 자동 감지)

2. **자동 정리 스케줄러** (`src/features/ml-training/lib/cleanup-scheduler.ts`)
   - 24시간마다 자동 정리 실행
   - `startCleanupScheduler()`: 스케줄러 시작
   - `stopCleanupScheduler()`: 스케줄러 중지
   - `runManualCleanup()`: 수동 정리 실행
   - 마지막 정리 시간 추적

3. **마이그레이션 UI 컴포넌트** (`src/features/ml-training/components/MigrationDialog.tsx`)
   - 마이그레이션 진행률 표시
   - 에러 처리 및 사용자 알림
   - 완료 상태 확인

4. **앱 초기화 로직** (`src/app/ml-training/layout.tsx`)
   - 마이그레이션 필요 시 자동 표시
   - 자동 정리 스케줄러 자동 시작
   - 모든 ML Training 페이지에 적용

5. **통계 페이지 네비게이션 추가** (`src/features/ml-training/components/MLTrainingTabs.tsx`)
   - 통계 탭 추가
   - 5개 탭으로 확장 (데이터셋, 학습, 평가, 실시간, 통계)

#### 사용 방법

##### 자동 정리 스케줄러

```typescript
import { startCleanupScheduler, runManualCleanup } from '@/features/ml-training/lib/cleanup-scheduler';

// 스케줄러 시작 (24시간마다 자동 실행)
startCleanupScheduler({
  archiveDays: 30,
  removeAfterUpload: false,
  minUsageCount: 5,
});

// 수동 정리 실행
const result = await runManualCleanup({
  archiveDays: 30,
  removeAfterUpload: true,
});
```

##### 마이그레이션

마이그레이션은 앱 초기화 시 자동으로 확인됩니다. 필요 시 `MigrationDialog`가 표시됩니다.

#### ⚠️ 주의사항

- IndexedDB 압축은 `ENABLE_COMPRESSION` 플래그로 제어됩니다. 기본값은 `true`입니다.
- 자동 정리는 24시간마다 실행됩니다. 수동으로 실행하려면 `runManualCleanup()`을 호출하세요.
- 마이그레이션은 앱 초기화 시 자동으로 확인되며, 필요 시 다이얼로그가 표시됩니다.
- 압축된 데이터와 압축되지 않은 데이터를 자동으로 구분하여 처리합니다.

### 5.7 향후 개선 사항

1. **실제 Carelink API 연동**: 모의 구현을 실제 API로 교체
2. **데이터 압축률 모니터링**: 실제 압축률 통계 수집 및 표시
3. **자동 정리 설정 UI**: 사용자가 정리 옵션을 설정할 수 있는 UI
4. **충돌 해결 UI**: 동기화 충돌 시 사용자가 해결할 수 있는 UI
5. **IndexedDB 크기 측정**: 실제 IndexedDB 사용량 정확히 측정

---

## 6. 파일 구조 변경 사항

### 6.1 새로 생성할 파일

```
src/features/ml-training/
├── lib/
│   ├── indexeddb.ts              # IndexedDB 관리 (압축 지원)
│   ├── carelink-client.ts         # Carelink API 클라이언트
│   ├── model-uploader.ts          # 모델 업로드 유틸리티 ✅
│   ├── data-compressor.ts         # 데이터 압축 유틸리티 ✅
│   ├── migration.ts              # 마이그레이션 스크립트 ✅
│   ├── auto-cleanup.ts            # 자동 정리 기능 ✅
│   ├── cleanup-scheduler.ts       # 자동 정리 스케줄러 ✅
│   ├── realtime-sync.ts           # 실시간 동기화 ✅
│   └── data-export.ts             # 데이터 내보내기/가져오기 ✅
├── components/
│   ├── ModelManager.tsx           # 모델 관리 UI ✅
│   ├── ModelSearch.tsx            # 모델 검색 UI ✅
│   ├── ModelUploadDialog.tsx     # 모델 업로드 다이얼로그 ✅
│   ├── ModelVersionManager.tsx   # 모델 버전 관리 UI ✅
│   ├── MigrationDialog.tsx        # 마이그레이션 다이얼로그 ✅
│   ├── StatisticsDashboard.tsx   # 통계 대시보드 ✅
│   └── MLTrainingTabs.tsx         # ML Training 탭 네비게이션 (통계 탭 추가) ✅
└── app/
    └── ml-training/
        ├── layout.tsx             # ML Training 레이아웃 (마이그레이션, 자동 정리) ✅
        ├── models/
        │   └── [modelId]/
        │       └── page.tsx       # 모델 상세 페이지 ✅
        └── statistics/
            └── page.tsx           # 통계 대시보드 페이지 ✅
```

### 6.2 수정할 파일

```
src/features/ml-training/
├── types.ts                       # 타입 정의 업데이트
├── store/
│   ├── datasetStore.ts           # 데이터 계층화 적용
│   ├── modelStore.ts             # 데이터 계층화 및 모델 관리 기능 추가
│   └── evaluationStore.ts        # 데이터 계층화 적용
└── lib/
    ├── training-client.ts        # Carelink 연동 추가
    └── predictor.ts             # Carelink 연동 추가
```

### 6.3 설치할 패키지

```json
{
  "dependencies": {
    "idb": "^8.0.0",
    "lz-string": "^1.4.4",
    "axios": "^1.6.0"
  }
}
```

---

## 7. 데이터 마이그레이션 가이드

### 7.1 마이그레이션 전 준비사항

1. **데이터 백업**
   - 현재 localStorage 데이터 전체 백업
   - JSON 파일로 내보내기

2. **환경 확인**
   - IndexedDB 지원 여부 확인
   - 브라우저 호환성 확인

3. **사용자 알림**
   - 마이그레이션 진행 시 사용자에게 알림
   - 예상 소요 시간 안내

### 7.2 마이그레이션 절차

#### Step 1: 데이터 백업

```typescript
// 마이그레이션 전 백업
const backup = {
  timestamp: new Date().toISOString(),
  datasets: getAllDatasets(),
  models: getAllModels(),
  evaluations: getAllEvaluations()
};

localStorage.setItem('pre-migration-backup', JSON.stringify(backup));
```

#### Step 2: IndexedDB 초기화

```typescript
// IndexedDB 초기화
const db = await initIndexedDB();
```

#### Step 3: 데이터 분리 및 저장

```typescript
// 각 데이터셋에 대해
for (const dataset of datasets) {
  // 1. Metadata 추출
  const metadata = extractMetadata(dataset);
  
  // 2. Full Data 추출
  const fullData = extractFullData(dataset);
  
  // 3. IndexedDB에 Full Data 저장
  await saveDatasetFullData(dataset.id, fullData);
  
  // 4. Store에 Metadata만 저장 (자동으로 localStorage에 저장됨)
  await updateDatasetMetadata(dataset.id, metadata);
}
```

#### Step 4: 검증

```typescript
// 마이그레이션 검증
const migratedDatasets = getAllDatasets();
for (const dataset of migratedDatasets) {
  const fullData = await loadDatasetFullData(dataset.id);
  if (!fullData) {
    throw new Error(`Dataset ${dataset.id} migration failed`);
  }
}
```

#### Step 5: 마이그레이션 완료 플래그 설정

```typescript
localStorage.setItem('migration-completed', 'true');
localStorage.setItem('migration-date', new Date().toISOString());
```

### 7.3 롤백 절차

마이그레이션 실패 시 롤백:

```typescript
// 백업 데이터 복원
const backup = JSON.parse(localStorage.getItem('pre-migration-backup') || '{}');

// 기존 데이터 삭제
clearAllData();

// 백업 데이터 복원
for (const dataset of backup.datasets) {
  await addDataset(dataset);
}
```

---

## 8. 테스트 가이드

### 8.1 단위 테스트

#### IndexedDB 유틸리티 테스트

**파일**: `src/features/ml-training/lib/__tests__/indexeddb.test.ts`

**테스트 항목**:
- IndexedDB 초기화
- 데이터 저장/조회/삭제
- 마이그레이션 로직

#### Carelink API 클라이언트 테스트

**파일**: `src/features/ml-training/lib/__tests__/carelink-client.test.ts`

**테스트 항목**:
- API 요청/응답 처리
- 에러 처리
- 재시도 로직

#### 데이터 압축 테스트

**파일**: `src/features/ml-training/lib/__tests__/data-compressor.test.ts`

**테스트 항목**:
- 압축/해제 정확성
- 압축률 확인
- 성능 측정

### 8.2 통합 테스트

#### 데이터 계층화 테스트

**테스트 항목**:
- Metadata와 Full Data 분리 저장
- 데이터 로드 시 정확성
- 성능 개선 확인

#### Carelink 연동 테스트

**테스트 항목**:
- 데이터셋 업로드/다운로드
- 모델 정보 동기화
- 학습 작업 추적

#### 모델 관리 기능 테스트

**테스트 항목**:
- 모델 업로드
- 공개 설정 변경
- 모델 검색 및 필터링
- 버전 관리

### 8.3 E2E 테스트

#### 마이그레이션 시나리오

1. 기존 데이터가 있는 상태에서 앱 실행
2. 마이그레이션 진행 확인
3. 데이터 정상 로드 확인

#### 모델 업로드 시나리오

1. 로컬 모델 학습 완료
2. 모델 업로드
3. Carelink에서 모델 확인
4. 모델 다운로드 및 사용

### 8.4 성능 테스트

#### 목록 조회 성능

- **Before**: 전체 데이터 로드 (수백 ms)
- **After**: Metadata만 로드 (수십 ms)

#### 데이터 저장 성능

- **Before**: localStorage에 전체 저장
- **After**: Metadata는 localStorage, Full Data는 IndexedDB

---

## 9. 배포 가이드

### 9.1 배포 전 체크리스트

- [ ] 모든 테스트 통과
- [ ] 마이그레이션 스크립트 검증 완료
- [ ] 에러 처리 및 로깅 구현
- [ ] 사용자 알림 메시지 준비
- [ ] 롤백 계획 수립

### 9.2 단계별 배포

#### Step 1: 개발 환경 배포

1. 개발 서버에 배포
2. 마이그레이션 테스트
3. 기능 테스트

#### Step 2: 스테이징 환경 배포

1. 스테이징 서버에 배포
2. 실제 데이터로 마이그레이션 테스트
3. 성능 테스트

#### Step 3: 프로덕션 배포

1. 점진적 배포 (Canary 배포)
2. 일부 사용자에게 먼저 배포
3. 모니터링 및 피드백 수집
4. 전체 배포

### 9.3 모니터링

#### 주요 모니터링 지표

- 마이그레이션 성공률
- 데이터 로드 성능
- API 호출 성공률
- 에러 발생률
- 사용자 피드백

#### 로깅

- 마이그레이션 진행 상황
- API 호출 로그
- 에러 로그
- 성능 메트릭

### 9.4 사용자 가이드

#### 마이그레이션 안내

사용자에게 다음을 안내:

1. **마이그레이션 필요성**
   - 용량 문제 해결
   - 성능 개선
   - 새로운 기능 활용

2. **마이그레이션 절차**
   - 자동 진행
   - 예상 소요 시간
   - 진행률 표시

3. **주의사항**
   - 마이그레이션 중 앱 사용 제한
   - 데이터 백업 권장
   - 문제 발생 시 문의 방법

---

## 10. 주의사항 및 제약사항

### 10.1 주의사항

1. **데이터 손실 방지**
   - 마이그레이션 전 반드시 백업
   - 롤백 계획 수립
   - 단계적 마이그레이션

2. **성능 고려**
   - 대용량 데이터 처리 시 메모리 사용량 주의
   - 비동기 처리로 UI 블로킹 방지
   - 진행률 표시로 사용자 경험 개선

3. **호환성**
   - 브라우저별 IndexedDB 지원 확인
   - 구형 브라우저 대응 방안

### 10.2 제약사항

1. **IndexedDB 용량**
   - 브라우저별 용량 제한 상이
   - 용량 초과 시 처리 방안 필요

2. **Carelink API**
   - API 제한 (Rate Limit)
   - 네트워크 오류 처리
   - 서버 장애 대응

3. **동시성**
   - 여러 탭에서 동시 접근 시 동기화 필요
   - 충돌 해결 로직 구현

---

## 11. 참고 자료

### 문서
- [ML_model_management.md](./ML_model_management.md) - 전체 방안 문서
- [CARELINK_API_SPECIFICATION.md](../../CARELINK_API_SPECIFICATION.md) - Carelink AI Service API 명세서
  - 학습 API: POST `/api/v1/train`, GET `/api/v1/train/{job_id}` 등
  - 예측 API: POST `/api/v1/predict`
  - 모델 정보 API: GET `/api/v1/models`

### 라이브러리 문서
- [idb - IndexedDB wrapper](https://github.com/jakearchibald/idb)
- [lz-string - String compression](https://github.com/pieroxy/lz-string)
- [axios - HTTP client](https://axios-http.com/)

### 브라우저 호환성
- [IndexedDB Browser Support](https://caniuse.com/indexeddb)
- [localStorage Browser Support](https://caniuse.com/namevalue-storage)

---

**문서 끝**

