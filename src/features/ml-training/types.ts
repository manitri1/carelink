/**
 * ML Training 관련 타입 정의
 */

export type ModelStatus = 'idle' | 'running' | 'completed' | 'failed';

export interface MLModel {
  id: string;
  name: string;
  version: string;
  status: ModelStatus;
  jobId?: string;
  createdAt: string;
  completedAt?: string;
  duration?: number; // 소요 시간 (분)
  
  // 학습 파라미터
  hyperparameters: {
    epochs: number;
    batchSize: number;
    learningRate: number;
    hiddenDim?: number;
    numLayers?: number;
    dropout?: number;
    trainRatio: number;
    valRatio: number;
    testRatio: number;
  };
  
  // 학습 결과
  finalMetrics?: {
    train_loss: number;
    val_loss: number;
    train_accuracy: number;
    val_accuracy: number;
    test_accuracy: number;
    best_val_loss: number;
  };
  
  // 모델 정보
  modelPath?: string;
  datasetId?: string;
  datasetName?: string;
  
  // Carelink 동기화 정보
  carelink?: {
    modelId?: string;
    uploadedAt?: string;
    lastSyncedAt?: string;
    syncStatus: 'local' | 'uploaded' | 'synced' | 'conflict';
  };
}

export interface MLDataset {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  sequences: {
    train: number;
    validation: number;
    test: number;
  };
  totalCount: number;
}

