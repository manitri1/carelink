/**
 * Carelink AI Service API 클라이언트
 * 
 * 모델 학습, 데이터셋 관리, 모델 정보 동기화 등의 기능을 제공합니다.
 */
import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios';

// API 기본 URL
const CARELINK_AI_SERVICE_URL =
  process.env.NEXT_PUBLIC_CARELINK_AI_SERVICE_URL || 'http://localhost:3001';

// 타입 정의
export interface LocationData {
  latitude: number;
  longitude: number;
  timestamp: string;
  speed?: number;
  heading?: number;
  accuracy?: number;
  altitude?: number;
  batteryLevel?: number;
}

export interface DatasetItem {
  patternType: 'normal' | 'anomaly' | 'wandering';
  locations: LocationData[];
  label: 'normal' | 'anomaly' | 'wandering';
}

export interface TrainRequest {
  modelName: string;
  dataset: DatasetItem[];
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

export type TrainingStatus = 'running' | 'completed' | 'failed';

export interface TrainingMetrics {
  train_loss: number[];
  val_loss: number[];
  train_accuracy: number[];
  val_accuracy: number[];
}

export interface TrainingStatusResponse {
  jobId: string;
  status: TrainingStatus;
  progress: number;
  currentEpoch: number;
  totalEpochs: number;
  metrics?: TrainingMetrics;
  startedAt?: string;
  completedAt?: string | null;
  error?: string | null;
  finalMetrics?: {
    train_loss: number;
    val_loss: number;
    train_accuracy: number;
    val_accuracy: number;
    test_accuracy: number;
    best_val_loss: number;
  };
  modelPath?: string | null;
}

export interface TrainingMetricsResponse {
  jobId: string;
  metrics: TrainingMetrics;
}

export interface TrainingJobSummary {
  jobId: string;
  status: TrainingStatus;
  progress: number;
  startedAt?: string;
  completedAt?: string | null;
}

export interface CarelinkClientConfig {
  baseURL?: string;
  apiKey?: string;
  timeout?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

/**
 * Carelink API 클라이언트 클래스
 */
export class CarelinkClient {
  private axiosInstance: AxiosInstance;
  private apiKey?: string;
  private retryAttempts: number;
  private retryDelay: number;

  constructor(config: CarelinkClientConfig = {}) {
    const baseURL = config.baseURL || CARELINK_AI_SERVICE_URL;
    this.apiKey = config.apiKey;
    this.retryAttempts = config.retryAttempts || 3;
    this.retryDelay = config.retryDelay || 1000;

    this.axiosInstance = axios.create({
      baseURL,
      timeout: config.timeout || 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 요청 인터셉터: API 키 추가
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.apiKey) {
          config.headers.Authorization = `Bearer ${this.apiKey}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 응답 인터셉터: 에러 처리
    this.axiosInstance.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

        // 재시도 로직
        if (
          error.response?.status &&
          [500, 502, 503, 504].includes(error.response.status) &&
          originalRequest &&
          !originalRequest._retry
        ) {
          originalRequest._retry = true;

          for (let i = 0; i < this.retryAttempts; i++) {
            await new Promise((resolve) => setTimeout(resolve, this.retryDelay * (i + 1)));
            try {
              return await this.axiosInstance(originalRequest);
            } catch (retryError) {
              if (i === this.retryAttempts - 1) {
                throw retryError;
              }
            }
          }
        }

        return Promise.reject(error);
      }
    );
  }

  /**
   * API 키 설정
   */
  setApiKey(apiKey: string): void {
    this.apiKey = apiKey;
  }

  /**
   * 모델 학습 시작
   */
  async startTraining(request: TrainRequest): Promise<TrainResponse> {
    try {
      const response = await this.axiosInstance.post<TrainResponse>('/api/v1/train', request);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.detail || error.message || '학습 시작 실패';
        throw new Error(message);
      }
      throw error;
    }
  }

  /**
   * 학습 작업 상태 조회
   */
  async getTrainingStatus(jobId: string): Promise<TrainingStatusResponse> {
    try {
      const response = await this.axiosInstance.get<TrainingStatusResponse>(
        `/api/v1/train/${jobId}`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          throw new Error('학습 작업을 찾을 수 없습니다.');
        }
        const message = error.response?.data?.detail || error.message || '상태 조회 실패';
        throw new Error(message);
      }
      throw error;
    }
  }

  /**
   * 학습 메트릭 조회
   */
  async getTrainingMetrics(jobId: string): Promise<TrainingMetricsResponse> {
    try {
      const response = await this.axiosInstance.get<TrainingMetricsResponse>(
        `/api/v1/train/${jobId}/metrics`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 404) {
          throw new Error('학습 작업을 찾을 수 없습니다.');
        }
        const message = error.response?.data?.detail || error.message || '메트릭 조회 실패';
        throw new Error(message);
      }
      throw error;
    }
  }

  /**
   * 학습 작업 목록 조회
   */
  async listTrainingJobs(): Promise<TrainingJobSummary[]> {
    try {
      const response = await this.axiosInstance.get<TrainingJobSummary[]>('/api/v1/train');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.detail || error.message || '작업 목록 조회 실패';
        throw new Error(message);
      }
      throw error;
    }
  }

  /**
   * 모델 목록 조회
   */
  async getModelList(): Promise<any[]> {
    try {
      const response = await this.axiosInstance.get<{ models: any[] }>('/api/v1/models');
      return response.data.models || [];
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.detail || error.message || '모델 목록 조회 실패';
        throw new Error(message);
      }
      throw error;
    }
  }

  /**
   * API 연결 상태 확인
   */
  async checkConnection(): Promise<{ connected: boolean; message: string }> {
    try {
      const response = await this.axiosInstance.get('/health', {
        timeout: 5000,
      });
      return {
        connected: true,
        message: 'Carelink AI Service에 연결되었습니다.',
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        if (error.code === 'ECONNREFUSED' || error.message.includes('Failed to fetch')) {
          return {
            connected: false,
            message: 'Carelink AI Service에 연결할 수 없습니다. 서비스가 실행 중인지 확인하세요.',
          };
        }
        if (error.response?.status === 404) {
          return {
            connected: false,
            message: 'Carelink AI Service의 헬스 체크 엔드포인트를 찾을 수 없습니다.',
          };
        }
        return {
          connected: false,
          message: `연결 오류: ${error.message}`,
        };
      }
      return {
        connected: false,
        message: '알 수 없는 오류가 발생했습니다.',
      };
    }
  }
}

// 싱글톤 인스턴스
let defaultClient: CarelinkClient | null = null;

/**
 * 기본 Carelink 클라이언트 인스턴스 반환
 */
export function getCarelinkClient(config?: CarelinkClientConfig): CarelinkClient {
  if (!defaultClient) {
    defaultClient = new CarelinkClient(config);
  }
  return defaultClient;
}

/**
 * 모델 학습 시작 (편의 함수)
 */
export async function startTraining(
  request: TrainRequest,
  apiEndpoint?: string,
  apiKey?: string
): Promise<TrainResponse> {
  const client = new CarelinkClient({
    baseURL: apiEndpoint,
    apiKey,
  });
  return client.startTraining(request);
}

/**
 * 학습 상태 조회 (편의 함수)
 */
export async function getTrainingStatus(
  jobId: string,
  apiEndpoint?: string,
  apiKey?: string
): Promise<TrainingStatusResponse> {
  const client = new CarelinkClient({
    baseURL: apiEndpoint,
    apiKey,
  });
  return client.getTrainingStatus(jobId);
}

/**
 * 학습 메트릭 조회 (편의 함수)
 */
export async function getTrainingMetrics(
  jobId: string,
  apiEndpoint?: string,
  apiKey?: string
): Promise<TrainingMetricsResponse> {
  const client = new CarelinkClient({
    baseURL: apiEndpoint,
    apiKey,
  });
  return client.getTrainingMetrics(jobId);
}

/**
 * 학습 작업 목록 조회 (편의 함수)
 */
export async function listTrainingJobs(
  apiEndpoint?: string,
  apiKey?: string
): Promise<TrainingJobSummary[]> {
  const client = new CarelinkClient({
    baseURL: apiEndpoint,
    apiKey,
  });
  return client.listTrainingJobs();
}

/**
 * API 연결 상태 확인 (편의 함수)
 */
export async function checkConnection(
  apiEndpoint?: string,
  apiKey?: string
): Promise<{ connected: boolean; message: string }> {
  const client = new CarelinkClient({
    baseURL: apiEndpoint,
    apiKey,
  });
  return client.checkConnection();
}

