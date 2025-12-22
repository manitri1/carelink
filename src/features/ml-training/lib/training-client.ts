/**
 * 학습 작업 추적 클라이언트
 * 
 * Carelink AI Service의 학습 작업을 추적하고 상태를 업데이트합니다.
 */
import {
  startTraining,
  getTrainingStatus,
  getTrainingMetrics as getMetrics,
  type TrainRequest,
  type TrainResponse,
  type TrainingStatusResponse,
  type TrainingMetricsResponse,
  type TrainingStatus,
} from './carelink-client';

export interface TrainingProgressCallback {
  (progress: {
    status: TrainingStatus;
    progress: number;
    currentEpoch: number;
    totalEpochs: number;
    metrics?: TrainingMetricsResponse['metrics'];
  }): void;
}

export interface TrainingCompleteCallback {
  (result: {
    jobId: string;
    finalMetrics?: TrainingStatusResponse['finalMetrics'];
    modelPath?: string;
  }): void;
}

export interface TrainingErrorCallback {
  (error: { jobId: string; error: string }): void;
}

export interface PollingConfig {
  interval?: number; // 폴링 간격 (ms), 기본값: 2000
  maxAttempts?: number; // 최대 폴링 횟수, 기본값: 무제한
  onProgress?: TrainingProgressCallback;
  onComplete?: TrainingCompleteCallback;
  onError?: TrainingErrorCallback;
}

/**
 * 학습 작업 시작 및 추적
 */
export async function startTrainingWithTracking(
  request: TrainRequest,
  apiEndpoint?: string,
  apiKey?: string,
  config: PollingConfig = {}
): Promise<{
  jobId: string;
  stopPolling: () => void;
}> {
  // 학습 시작
  const response = await startTraining(request, apiEndpoint, apiKey);
  const jobId = response.jobId;

  // 폴링 설정
  const interval = config.interval || 2000;
  const maxAttempts = config.maxAttempts;
  let attempts = 0;
  let polling = true;

  const stopPolling = () => {
    polling = false;
  };

  // 비동기 폴링 시작
  const pollStatus = async () => {
    while (polling) {
      try {
        // 최대 시도 횟수 확인
        if (maxAttempts && attempts >= maxAttempts) {
          stopPolling();
          break;
        }

        attempts++;

        // 상태 조회
        const status = await getTrainingStatus(jobId, apiEndpoint, apiKey);

        // 진행률 콜백 호출
        if (config.onProgress) {
          const metrics = status.metrics
            ? {
                train_loss: status.metrics.train_loss,
                val_loss: status.metrics.val_loss,
                train_accuracy: status.metrics.train_accuracy,
                val_accuracy: status.metrics.val_accuracy,
              }
            : undefined;

          config.onProgress({
            status: status.status,
            progress: status.progress,
            currentEpoch: status.currentEpoch,
            totalEpochs: status.totalEpochs,
            metrics,
          });
        }

        // 완료 확인
        if (status.status === 'completed') {
          stopPolling();
          if (config.onComplete) {
            config.onComplete({
              jobId,
              finalMetrics: status.finalMetrics,
              modelPath: status.modelPath || undefined,
            });
          }
          break;
        }

        // 실패 확인
        if (status.status === 'failed') {
          stopPolling();
          if (config.onError) {
            config.onError({
              jobId,
              error: status.error || '학습 실패',
            });
          }
          break;
        }

        // 다음 폴링까지 대기
        await new Promise((resolve) => setTimeout(resolve, interval));
      } catch (error) {
        stopPolling();
        if (config.onError) {
          config.onError({
            jobId,
            error: error instanceof Error ? error.message : '알 수 없는 오류',
          });
        }
        break;
      }
    }
  };

  // 폴링 시작 (비동기)
  pollStatus().catch((error) => {
    if (config.onError) {
      config.onError({
        jobId,
        error: error instanceof Error ? error.message : '폴링 오류',
      });
    }
  });

  return {
    jobId,
    stopPolling,
  };
}

/**
 * 학습 상태 주기적 조회 (Polling)
 */
export async function pollTrainingStatus(
  jobId: string,
  apiEndpoint?: string,
  apiKey?: string,
  config: PollingConfig = {}
): Promise<{
  stopPolling: () => void;
}> {
  const interval = config.interval || 2000;
  const maxAttempts = config.maxAttempts;
  let attempts = 0;
  let polling = true;

  const stopPolling = () => {
    polling = false;
  };

  const poll = async () => {
    while (polling) {
      try {
        if (maxAttempts && attempts >= maxAttempts) {
          stopPolling();
          break;
        }

        attempts++;

        const status = await getTrainingStatus(jobId, apiEndpoint, apiKey);

        if (config.onProgress) {
          const metrics = status.metrics
            ? {
                train_loss: status.metrics.train_loss,
                val_loss: status.metrics.val_loss,
                train_accuracy: status.metrics.train_accuracy,
                val_accuracy: status.metrics.val_accuracy,
              }
            : undefined;

          config.onProgress({
            status: status.status,
            progress: status.progress,
            currentEpoch: status.currentEpoch,
            totalEpochs: status.totalEpochs,
            metrics,
          });
        }

        if (status.status === 'completed') {
          stopPolling();
          if (config.onComplete) {
            config.onComplete({
              jobId,
              finalMetrics: status.finalMetrics,
              modelPath: status.modelPath || undefined,
            });
          }
          break;
        }

        if (status.status === 'failed') {
          stopPolling();
          if (config.onError) {
            config.onError({
              jobId,
              error: status.error || '학습 실패',
            });
          }
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, interval));
      } catch (error) {
        stopPolling();
        if (config.onError) {
          config.onError({
            jobId,
            error: error instanceof Error ? error.message : '상태 조회 오류',
          });
        }
        break;
      }
    }
  };

  poll().catch((error) => {
    if (config.onError) {
      config.onError({
        jobId,
        error: error instanceof Error ? error.message : '폴링 오류',
      });
    }
  });

  return { stopPolling };
}

/**
 * 학습 메트릭 조회
 */
export async function getTrainingMetrics(
  jobId: string,
  apiEndpoint?: string,
  apiKey?: string
): Promise<TrainingMetricsResponse> {
  return getMetrics(jobId, apiEndpoint, apiKey);
}

/**
 * 학습 완료 시 콜백 처리
 */
export function onTrainingComplete(
  jobId: string,
  callback: TrainingCompleteCallback,
  apiEndpoint?: string,
  apiKey?: string
): () => void {
  let isActive = true;

  const checkComplete = async () => {
    while (isActive) {
      try {
        const status = await getTrainingStatus(jobId, apiEndpoint, apiKey);

        if (status.status === 'completed') {
          isActive = false;
          callback({
            jobId,
            finalMetrics: status.finalMetrics,
            modelPath: status.modelPath || undefined,
          });
          break;
        }

        if (status.status === 'failed') {
          isActive = false;
          break;
        }

        await new Promise((resolve) => setTimeout(resolve, 2000));
      } catch (error) {
        isActive = false;
        break;
      }
    }
  };

  checkComplete();

  return () => {
    isActive = false;
  };
}

