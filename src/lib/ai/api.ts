/**
 * AI 서비스 API 클라이언트
 */
import type { LocationLog } from '@/lib/location/types';

export interface LocationHistoryItem {
  latitude: number;
  longitude: number;
  timestamp: string;
  accuracy?: number;
  speed?: number;
  altitude?: number;
  heading?: number;
  batteryLevel?: number;
}

export interface AIPredictionRequest {
  patientId: string;
  locationLogId?: string;
  location: {
    latitude: number;
    longitude: number;
    timestamp: string;
    accuracy?: number;
    altitude?: number;
    speed?: number;
    heading?: number;
  };
  includeHistory?: boolean;
  locationHistory?: LocationHistoryItem[];
}

export interface AIPredictionResponse {
  success: boolean;
  prediction: {
    riskScore: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    isAnomaly: boolean;
            details?: {
              lstm?: {
                patternProb: {
                  normal: number;
                  anomaly: number;
                };
                locationError: number;
                originalLocationError?: number;
                nextLocationPrediction?: {
                  latitude: number;
                  longitude: number;
                };
                modelStatus?: 'trained' | 'untrained' | 'unknown';
              };
      isolationForest?: {
        anomalyScore: number;
        isAnomaly: boolean;
      };
    };
    recommendation?: {
      action: string;
      message: string;
    };
    timestamp: string;
  };
}

const AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_AI_SERVICE_URL ||
  process.env.NEXT_PUBLIC_CARELINK_AI_SERVICE_URL ||
  'http://localhost:3001';

// 프록시를 사용할지 직접 호출할지 결정
// 개발 환경에서는 프록시를 사용하여 CORS 문제를 해결
const USE_PROXY = process.env.NEXT_PUBLIC_AI_SERVICE_USE_PROXY !== 'false';
const PROXY_BASE_URL = '/api/ai-service';

// 실제 사용할 URL 결정
const getApiUrl = (path: string): string => {
  if (USE_PROXY && typeof window !== 'undefined') {
    // 클라이언트 사이드에서는 프록시 사용
    if (path === '') {
      return PROXY_BASE_URL;  // 슬래시 없이 route.ts와 매칭되도록
    }
    return `${PROXY_BASE_URL}/${path}`;
  }
  // 서버 사이드 또는 프록시 비활성화 시 직접 호출
  if (path === '') {
    return AI_SERVICE_URL;
  }
  return `${AI_SERVICE_URL}/${path}`;
};

/**
 * AI 위험 점수 예측
 */
export async function predictRiskScore(
  request: AIPredictionRequest
): Promise<AIPredictionResponse> {
  try {
    const response = await fetch(getApiUrl('api/v1/predict'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      
      // 422 오류인 경우 상세 정보 포함
      if (response.status === 422) {
        let errorMessage = error.message || '요청 데이터 유효성 검증 실패';
        
        // FastAPI 검증 오류 상세 정보 확인
        // 프록시에서 details로 감싸서 보낼 수도 있고, 직접 detail일 수도 있음
        const detailArray = 
          (error.details?.detail && Array.isArray(error.details.detail)) 
            ? error.details.detail 
            : (Array.isArray(error.detail) ? error.detail : null);
        
        if (detailArray) {
          const validationErrors = detailArray.map((err: any) => {
            const field = err.loc?.join('.') || 'unknown';
            const msg = err.msg || 'validation error';
            return `${field}: ${msg}`;
          }).join(', ');
          errorMessage = `유효성 검증 실패: ${validationErrors}`;
        }
        
        throw new Error(errorMessage);
      }
      
      throw new Error(error.error || error.message || 'AI 예측 실패');
    }

    const data = await response.json();
    
    // API 응답 형식 변환 (FastAPI 응답 형식에 맞춤)
    if (data.prediction) {
      return {
        success: true,
        prediction: {
          riskScore: data.prediction.riskScore,
          riskLevel: data.prediction.riskLevel,
          isAnomaly: data.prediction.isAnomaly,
          details: data.prediction.details,
          recommendation: data.prediction.recommendation,
          timestamp: data.prediction.timestamp,
        },
      };
    }
    
    // 기존 형식 호환성 유지
    return {
      success: true,
      prediction: {
        riskScore: data.riskScore || 0,
        riskLevel: data.riskLevel || 'low',
        isAnomaly: data.isAnomaly || false,
        timestamp: data.timestamp || new Date().toISOString(),
      },
    };
  } catch (error) {
    // 네트워크 에러 또는 서비스 미실행 시 처리
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      // 개발 환경에서만 경고 로그 출력 (프로덕션에서는 조용히 처리)
      if (process.env.NODE_ENV === 'development') {
        console.warn('[AI Service] 서비스에 연결할 수 없습니다. AI 서비스가 실행 중인지 확인하세요:', AI_SERVICE_URL);
      }
      throw new Error('AI 서비스에 연결할 수 없습니다. 서비스가 실행 중인지 확인하세요.');
    }
    throw error;
  }
}

/**
 * 위치 이력으로부터 위험 점수 계산
 */
export async function calculateRiskFromHistory(
  patientId: string,
  locationHistory: LocationLog[]
): Promise<AIPredictionResponse> {
  if (locationHistory.length === 0) {
    throw new Error('위치 이력이 없습니다');
  }

  const latestLocation = locationHistory[locationHistory.length - 1];

  // 위치 이력을 API 요청에 포함 (최근 60개만)
  const historyForRequest = locationHistory
    .slice(-60) // 최근 60개만
    .map((log): LocationHistoryItem => ({
      latitude: log.latitude,
      longitude: log.longitude,
      timestamp: log.timestamp instanceof Date 
        ? log.timestamp.toISOString() 
        : log.timestamp,
      accuracy: log.accuracy,
      speed: log.speed,
      altitude: log.altitude,
      heading: log.heading,
      batteryLevel: log.batteryLevel,
    }));

  // 디버깅: locationHistory 전달 여부 확인
  if (process.env.NODE_ENV === 'development') {
    console.log('[AI API] calculateRiskFromHistory 호출:', {
      patientId,
      locationHistoryCount: locationHistory.length,
      historyForRequestCount: historyForRequest.length,
      latestLocation: {
        id: latestLocation.id,
        latitude: latestLocation.latitude,
        longitude: latestLocation.longitude,
        timestamp: latestLocation.timestamp,
      },
    });
  }

  const request: AIPredictionRequest = {
    patientId,
    locationLogId: latestLocation.id,
    location: {
      latitude: latestLocation.latitude,
      longitude: latestLocation.longitude,
      timestamp: latestLocation.timestamp instanceof Date
        ? latestLocation.timestamp.toISOString()
        : latestLocation.timestamp,
      accuracy: latestLocation.accuracy,
    },
    includeHistory: true,
    locationHistory: historyForRequest, // 프론트엔드 위치 이력 포함
  };

  // 디버깅: API 요청 내용 확인
  if (process.env.NODE_ENV === 'development') {
    console.log('[AI API] API 요청 전송:', {
      patientId: request.patientId,
      locationHistoryCount: request.locationHistory?.length || 0,
      includeHistory: request.includeHistory,
    });
  }

  const response = await predictRiskScore(request);
  return response;
}

/**
 * 배치 예측 API
 */
export interface BatchPredictRequest {
  patientIds: string[];
  timeWindow?: number;
}

export interface BatchPredictResponse {
  success: boolean;
  predictions: Array<{
    patientId: string;
    prediction: AIPredictionResponse['prediction'];
  }>;
}

export async function batchPredict(
  request: BatchPredictRequest
): Promise<BatchPredictResponse> {
  // 데이터 검증 및 정규화
  if (!request.patientIds || request.patientIds.length === 0) {
    throw new Error('patientIds는 최소 1개 이상 필요합니다');
  }
  
  // timeWindow가 정수가 되도록 보장 (Pydantic은 int를 기대함)
  const validatedRequest = {
    patientIds: request.patientIds,
    timeWindow: request.timeWindow ? Math.floor(request.timeWindow) : 3600,
  };
  
  // 디버깅: 요청 데이터 확인 (개발 환경에서만)
  if (process.env.NODE_ENV === 'development') {
    console.log('[batchPredict] Sending request:', JSON.stringify(validatedRequest, null, 2));
  }
  
  const response = await fetch(getApiUrl('api/v1/predict/batch'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(validatedRequest),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    
    // 422 오류인 경우 상세 정보 포함
    if (response.status === 422) {
      let errorMessage = error.message || '요청 데이터 유효성 검증 실패';
      
      // FastAPI 검증 오류 상세 정보 확인
      // 프록시에서 details로 감싸서 보낼 수도 있고, 직접 detail일 수도 있음
      const detailArray = 
        (error.details?.detail && Array.isArray(error.details.detail)) 
          ? error.details.detail 
          : (Array.isArray(error.detail) ? error.detail : null);
      
      if (detailArray) {
        const validationErrors = detailArray.map((err: any) => {
          const field = err.loc?.join('.') || 'unknown';
          const msg = err.msg || 'validation error';
          return `${field}: ${msg}`;
        }).join(', ');
        errorMessage = `유효성 검증 실패: ${validationErrors}`;
      }
      
      throw new Error(errorMessage);
    }
    
    throw new Error(error.error || error.message || '배치 예측 실패');
  }

  return await response.json();
}

/**
 * 모델 목록 조회
 */
export interface ModelInfo {
  name: string;
  version: string;
  type: string;
  status: string;
  performance?: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    falsePositiveRate: number;
  };
  trainedAt?: string;
  lastUpdated?: string;
}

export interface ModelsResponse {
  models: ModelInfo[];
}

export async function getModels(): Promise<ModelsResponse> {
  const response = await fetch(getApiUrl('api/v1/models'), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '모델 목록 조회 실패');
  }

  return await response.json();
}

/**
 * 모델 상세 조회
 */
export async function getModel(modelId: string): Promise<ModelInfo> {
  const response = await fetch(getApiUrl(`api/v1/models/${modelId}`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '모델 조회 실패');
  }

  return await response.json();
}

/**
 * 모델 삭제
 */
export async function deleteModel(modelId: string): Promise<void> {
  const response = await fetch(getApiUrl(`api/v1/models/${modelId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '모델 삭제 실패');
  }
}

/**
 * 학습 시작
 */
export interface TrainRequest {
  modelName: string;
  dataset: Array<{
    patternType: string;
    locations: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
      speed?: number;
      heading?: number;
      accuracy?: number;
      altitude?: number;
      batteryLevel?: number;
    }>;
    label: string;
  }>;
  epochs?: number;
  batchSize?: number;
  learningRate?: number;
  hiddenDim?: number;
  numLayers?: number;
  dropout?: number;
  trainRatio?: number;
  valRatio?: number;
  testRatio?: number;
}

export interface TrainResponse {
  success: boolean;
  jobId: string;
  message: string;
}

export async function startTraining(request: TrainRequest): Promise<TrainResponse> {
  const response = await fetch(getApiUrl('api/v1/train'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 시작 실패');
  }

  return await response.json();
}

/**
 * 학습 작업 목록 조회
 */
export interface TrainingJob {
  jobId: string;
  status: 'running' | 'completed' | 'failed';
  progress: number;
  startedAt: string;
  completedAt?: string | null;
}

export async function getTrainingJobs(): Promise<TrainingJob[]> {
  const response = await fetch(getApiUrl('api/v1/train'), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 작업 목록 조회 실패');
  }

  return await response.json();
}

/**
 * 학습 작업 상태 조회
 */
export interface TrainingJobStatus extends TrainingJob {
  currentEpoch?: number;
  totalEpochs?: number;
  metrics?: {
    train_loss?: number[];
    val_loss?: number[];
    train_accuracy?: number[];
    val_accuracy?: number[];
  };
  error?: string | null;
  finalMetrics?: {
    test_accuracy?: number;
  } | null;
  modelPath?: string | null;
}

export async function getTrainingJobStatus(jobId: string): Promise<TrainingJobStatus> {
  const response = await fetch(getApiUrl(`api/v1/train/${jobId}`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 작업 상태 조회 실패');
  }

  return await response.json();
}

/**
 * 학습 메트릭 조회
 */
export interface TrainingMetrics {
  jobId: string;
  metrics: {
    train_loss: number[];
    val_loss: number[];
    train_accuracy: number[];
    val_accuracy: number[];
  };
}

export async function getTrainingMetrics(jobId: string): Promise<TrainingMetrics> {
  const response = await fetch(getApiUrl(`api/v1/train/${jobId}/metrics`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 메트릭 조회 실패');
  }

  return await response.json();
}

/**
 * 학습 결과 분석
 */
export interface TrainAnalyzeRequest {
  job_id: string;
}

export interface TrainAnalyzeResponse {
  job_id: string;
  analysis: {
    overall_performance: string;
    metrics?: {
      test_accuracy?: number;
      val_loss?: number;
    };
  };
  recommendations: string[];
}

export async function analyzeTraining(
  jobId: string
): Promise<TrainAnalyzeResponse> {
  const response = await fetch(getApiUrl(`api/v1/train/${jobId}/analyze`), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 결과 분석 실패');
  }

  return await response.json();
}

/**
 * 학습 설정 제안
 */
export interface SuggestConfigRequest {
  job_id: string;
}

export interface SuggestConfigResponse {
  suggestions: {
    epochs: number;
    batch_size: number;
    learning_rate: number;
    hidden_dim: number;
    num_layers: number;
    dropout: number;
  };
}

export async function suggestTrainingConfig(
  jobId: string
): Promise<SuggestConfigResponse> {
  const response = await fetch(getApiUrl('api/v1/train/suggest-config'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ job_id: jobId }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '학습 설정 제안 실패');
  }

  return await response.json();
}

/**
 * 데이터셋 목록 조회
 */
export interface Dataset {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  config: Record<string, unknown>;
  statistics?: {
    total_items: number;
    total_locations: number;
    pattern_types: Record<string, number>;
    labels: Record<string, number>;
    avg_locations_per_item: number;
  };
  data_size: number;
}

export interface DatasetsResponse {
  datasets: Dataset[];
  total: number;
}

export async function getDatasets(): Promise<DatasetsResponse> {
  const response = await fetch(getApiUrl('api/v1/datasets'), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '데이터셋 목록 조회 실패');
  }

  return await response.json();
}

/**
 * 데이터셋 상세 조회
 */
export async function getDataset(datasetId: string): Promise<Dataset> {
  const response = await fetch(getApiUrl(`api/v1/datasets/${datasetId}`), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '데이터셋 조회 실패');
  }

  return await response.json();
}

/**
 * 데이터셋 생성
 */
export interface CreateDatasetRequest {
  name: string;
  data: Array<{
    patternType: string;
    locations: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>;
    label: string;
  }>;
  config?: Record<string, unknown>;
}

export interface CreateDatasetResponse {
  id: string;
  name: string;
  created_at: string;
}

export async function createDataset(
  request: CreateDatasetRequest
): Promise<CreateDatasetResponse> {
  const response = await fetch(getApiUrl('api/v1/datasets'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '데이터셋 생성 실패');
  }

  return await response.json();
}

/**
 * 데이터셋 삭제
 */
export async function deleteDataset(datasetId: string): Promise<void> {
  const response = await fetch(getApiUrl(`api/v1/datasets/${datasetId}`), {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '데이터셋 삭제 실패');
  }
}

/**
 * 데이터셋 샘플 조회
 */
export interface DatasetSamplesParams {
  limit?: number;
  offset?: number;
}

export interface DatasetSamplesResponse {
  dataset_id: string;
  samples: Array<{
    patternType: string;
    locations: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>;
    label: string;
  }>;
  limit: number;
  offset: number;
  count: number;
}

export async function getDatasetSamples(
  datasetId: string,
  params?: DatasetSamplesParams
): Promise<DatasetSamplesResponse> {
  const queryParams = new URLSearchParams();
  if (params?.limit) queryParams.append('limit', params.limit.toString());
  if (params?.offset) queryParams.append('offset', params.offset.toString());

  const url = `${getApiUrl(`api/v1/datasets/${datasetId}/samples`)}${
    queryParams.toString() ? `?${queryParams.toString()}` : ''
  }`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '데이터셋 샘플 조회 실패');
  }

  return await response.json();
}

/**
 * 모델 평가
 */
export interface EvaluateRequest {
  model_path: string;
  test_data: Array<{
    patternType: string;
    locations: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>;
    label: string;
  }>;
  model_config: {
    hidden_dim: number;
    num_layers: number;
    dropout: number;
  };
}

export interface EvaluateResponse {
  eval_id: string;
  model_path: string;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1_score: number;
  };
  confusion_matrix: number[][];
  classification_report: Record<string, {
    precision: number;
    recall: number;
    'f1-score': number;
  }>;
  test_samples: number;
  evaluated_at: string;
}

export async function evaluateModel(
  request: EvaluateRequest
): Promise<EvaluateResponse> {
  const response = await fetch(getApiUrl('api/v1/evaluate'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '모델 평가 실패');
  }

  return await response.json();
}

/**
 * 평가 결과 분석
 */
export interface EvaluateAnalyzeRequest {
  evaluation_result: {
    metrics: {
      accuracy: number;
      precision: number;
      recall: number;
      f1_score: number;
    };
  };
}

export interface EvaluateAnalyzeResponse {
  overall_performance: string;
  recommendations: string[];
}

export async function analyzeEvaluation(
  request: EvaluateAnalyzeRequest
): Promise<EvaluateAnalyzeResponse> {
  const response = await fetch(getApiUrl('api/v1/evaluate/analyze'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '평가 결과 분석 실패');
  }

  return await response.json();
}

/**
 * 평가 설정 제안
 */
export interface EvaluateSuggestConfigResponse {
  suggestions: {
    epochs: number;
    batch_size: number;
    learning_rate: number;
    hidden_dim: number;
    num_layers: number;
    dropout: number;
  };
}

export async function suggestEvaluateConfig(): Promise<EvaluateSuggestConfigResponse> {
  const response = await fetch(getApiUrl('api/v1/evaluate/suggest-config'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '평가 설정 제안 실패');
  }

  return await response.json();
}

/**
 * 루트 엔드포인트 (서비스 정보)
 */
export interface RootResponse {
  service: string;
  version: string;
  status: string;
}

export async function getRoot(): Promise<RootResponse> {
  const response = await fetch(getApiUrl(''), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '서비스 정보 조회 실패');
  }

  return await response.json();
}

/**
 * 헬스 체크
 */
export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  components: {
    database: {
      status: string;
      type: string;
    };
    storage: {
      status: string;
    };
    models: {
      status: string;
      path: string;
    };
  };
  metrics: {
    active_training_jobs: number;
    total_datasets: number;
    total_models: number;
  };
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(getApiUrl('health'), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '헬스 체크 실패');
  }

  return await response.json();
}

