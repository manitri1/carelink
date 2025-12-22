/**
 * AI 서비스 API 테스트용 목업 데이터 생성 유틸리티
 */

function generateUUID(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function generatePatientId(): string {
  return `550e8400-e29b-41d4-a716-${Math.random().toString(36).substring(2, 15)}`;
}

function generateLocationLogId(): string {
  return `660e8400-e29b-41d4-a716-${Math.random().toString(36).substring(2, 15)}`;
}

function generateTimestamp(offsetSeconds = 0): string {
  const date = new Date();
  date.setSeconds(date.getSeconds() + offsetSeconds);
  return date.toISOString();
}

/**
 * 예측 API 요청 데이터 생성
 */
export function generatePredictRequest() {
  const now = new Date();
  const patientId = generatePatientId();
  const locationLogId = generateLocationLogId();
  
  // 위치 이력 생성 (최근 5분간, 5초 간격)
  const locationHistory = [];
  for (let i = 10; i >= 0; i--) {
    const offset = -i * 5;
    locationHistory.push({
      latitude: 37.5665 + (Math.random() - 0.5) * 0.01,
      longitude: 126.9780 + (Math.random() - 0.5) * 0.01,
      timestamp: generateTimestamp(offset),
      accuracy: 10 + Math.random() * 5,
      speed: 0.5 + Math.random() * 2,
      heading: Math.random() * 360,
      altitude: 50 + Math.random() * 20,
      batteryLevel: Math.floor(80 + Math.random() * 20), // int로 변환
    });
  }

  return {
    patientId,
    locationLogId,
    location: {
      latitude: 37.5665,
      longitude: 126.9780,
      altitude: 50.0,
      accuracy: 10.0,
      timestamp: now.toISOString(),
      speed: 1.5,
      heading: 45.0,
      batteryLevel: 85,
    },
    includeHistory: true,
    locationHistory,
  };
}

/**
 * 배치 예측 API 요청 데이터 생성
 */
export function generateBatchPredictRequest() {
  return {
    patientIds: [
      generatePatientId(),
      generatePatientId(),
      generatePatientId(),
    ],
    timeWindow: 3600,
  };
}

/**
 * 학습 API 요청 데이터 생성
 */
export function generateTrainRequest() {
  const dataset = [];
  
  // 정상 패턴 데이터
  for (let i = 0; i < 5; i++) {
    const locations = [];
    const centerLat = 37.5665 + (Math.random() - 0.5) * 0.01;
    const centerLon = 126.9780 + (Math.random() - 0.5) * 0.01;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: centerLat + (Math.random() - 0.5) * 0.001,
        longitude: centerLon + (Math.random() - 0.5) * 0.001,
        timestamp: generateTimestamp(-j * 5),
        speed: 0.5 + Math.random() * 1.5,
        heading: Math.random() * 360,
        accuracy: 10 + Math.random() * 5,
        altitude: 50 + Math.random() * 20,
        batteryLevel: 80 + Math.random() * 20,
      });
    }
    
    dataset.push({
      patternType: 'normal',
      locations,
      label: 'normal',
    });
  }
  
  // 비정상 패턴 데이터
  for (let i = 0; i < 3; i++) {
    const locations = [];
    const startLat = 37.5665;
    const startLon = 126.9780;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: startLat + (Math.random() - 0.5) * 0.1,
        longitude: startLon + (Math.random() - 0.5) * 0.1,
        timestamp: generateTimestamp(-j * 5),
        speed: 3 + Math.random() * 5,
        heading: Math.random() * 360,
        accuracy: 10 + Math.random() * 5,
        altitude: 50 + Math.random() * 20,
        batteryLevel: 80 + Math.random() * 20,
      });
    }
    
    dataset.push({
      patternType: 'anomaly',
      locations,
      label: 'anomaly',
    });
  }

  return {
    modelName: `Test Model ${new Date().toISOString()}`,
    dataset,
    epochs: 100,
    batchSize: 32,
    learningRate: 0.001,
    hiddenDim: 128,
    numLayers: 2,
    dropout: 0.2,
    trainRatio: 0.7,
    valRatio: 0.15,
    testRatio: 0.15,
  };
}

/**
 * 데이터셋 생성 API 요청 데이터 생성
 */
export function generateDatasetRequest() {
  const data = [];
  
  // 정상 패턴
  for (let i = 0; i < 3; i++) {
    const locations = [];
    const centerLat = 37.5665 + (Math.random() - 0.5) * 0.01;
    const centerLon = 126.9780 + (Math.random() - 0.5) * 0.01;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: centerLat + (Math.random() - 0.5) * 0.001,
        longitude: centerLon + (Math.random() - 0.5) * 0.001,
        timestamp: generateTimestamp(-j * 5),
      });
    }
    
    data.push({
      patternType: 'normal',
      locations,
      label: 'normal',
    });
  }
  
  // 비정상 패턴
  for (let i = 0; i < 2; i++) {
    const locations = [];
    const startLat = 37.5665;
    const startLon = 126.9780;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: startLat + (Math.random() - 0.5) * 0.1,
        longitude: startLon + (Math.random() - 0.5) * 0.1,
        timestamp: generateTimestamp(-j * 5),
      });
    }
    
    data.push({
      patternType: 'anomaly',
      locations,
      label: 'anomaly',
    });
  }

  return {
    name: `Test Dataset ${new Date().toISOString()}`,
    data,
    config: {},
  };
}

/**
 * 평가 API 요청 데이터 생성
 */
export function generateEvaluateRequest() {
  const testData = [];
  
  // 정상 패턴
  for (let i = 0; i < 2; i++) {
    const locations = [];
    const centerLat = 37.5665 + (Math.random() - 0.5) * 0.01;
    const centerLon = 126.9780 + (Math.random() - 0.5) * 0.01;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: centerLat + (Math.random() - 0.5) * 0.001,
        longitude: centerLon + (Math.random() - 0.5) * 0.001,
        timestamp: generateTimestamp(-j * 5),
      });
    }
    
    testData.push({
      patternType: 'normal',
      locations,
      label: 'normal',
    });
  }
  
  // 비정상 패턴
  for (let i = 0; i < 2; i++) {
    const locations = [];
    const startLat = 37.5665;
    const startLon = 126.9780;
    
    for (let j = 0; j < 10; j++) {
      locations.push({
        latitude: startLat + (Math.random() - 0.5) * 0.1,
        longitude: startLon + (Math.random() - 0.5) * 0.1,
        timestamp: generateTimestamp(-j * 5),
      });
    }
    
    testData.push({
      patternType: 'anomaly',
      locations,
      label: 'anomaly',
    });
  }

  return {
    model_path: './models/location_pattern_lstm.pth',
    test_data: testData,
    model_config: {
      hidden_dim: 128,
      num_layers: 2,
      dropout: 0.2,
    },
  };
}

/**
 * 평가 분석 API 요청 데이터 생성
 */
export function generateEvaluateAnalyzeRequest() {
  return {
    evaluation_result: {
      metrics: {
        accuracy: 0.94,
        precision: 0.92,
        recall: 0.95,
        f1_score: 0.93,
      },
    },
  };
}

/**
 * 학습 설정 제안 API 요청 데이터 생성
 */
export function generateTrainSuggestConfigRequest() {
  return {
    job_id: generateUUID(),
  };
}

/**
 * 학습 분석 API 요청 데이터 생성 (job_id만 필요)
 */
export function generateTrainAnalyzeRequest(jobId?: string) {
  return {
    job_id: jobId || generateUUID(),
  };
}

