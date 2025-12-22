/**
 * 위치 데이터 처리 과정 로깅 유틸리티
 * 단계별 처리 시간, 위치 정보 등을 구조화된 형식으로 로깅합니다.
 */

export interface LocationProcessingStep {
  step: string;
  stepName: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    altitude?: number;
    timestamp: Date;
  };
  deviceId?: string;
  patientId?: string;
  result?: 'success' | 'error' | 'skipped';
  error?: string;
  metadata?: Record<string, any>;
}

export class LocationLogger {
  private steps: LocationProcessingStep[] = [];
  private startTime: number;
  private requestId: string;

  constructor(requestId?: string) {
    this.requestId = requestId || `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    this.startTime = Date.now();
  }

  /**
   * 단계 시작
   */
  startStep(step: string, stepName: string, metadata?: Record<string, any>): void {
    const stepData: LocationProcessingStep = {
      step,
      stepName,
      startTime: Date.now(),
      ...(metadata && { metadata }),
    };
    this.steps.push(stepData);
  }

  /**
   * 단계 완료
   */
  completeStep(
    step: string,
    result: 'success' | 'error' | 'skipped' = 'success',
    location?: {
      latitude: number;
      longitude: number;
      accuracy?: number;
      speed?: number;
      altitude?: number;
      timestamp: Date;
    },
    metadata?: Record<string, any>
  ): void {
    const stepData = this.steps.find(s => s.step === step && !s.endTime);
    if (!stepData) {
      console.warn(`[LocationLogger] Step not found: ${step}`);
      return;
    }

    const endTime = Date.now();
    stepData.endTime = endTime;
    stepData.duration = endTime - stepData.startTime;
    stepData.result = result;
    if (location) {
      stepData.location = location;
    }
    if (metadata) {
      stepData.metadata = { ...stepData.metadata, ...metadata };
    }

    // 로그 출력
    this.logStep(stepData);
  }

  /**
   * 위치 정보 업데이트
   */
  updateLocation(
    step: string,
    location: {
      latitude: number;
      longitude: number;
      accuracy?: number;
      speed?: number;
      altitude?: number;
      timestamp: Date;
    }
  ): void {
    const stepData = this.steps.find(s => s.step === step);
    if (stepData) {
      stepData.location = location;
    }
  }

  /**
   * 디바이스/환자 정보 업데이트
   */
  updateDeviceInfo(step: string, deviceId?: string, patientId?: string): void {
    const stepData = this.steps.find(s => s.step === step);
    if (stepData) {
      if (deviceId) stepData.deviceId = deviceId;
      if (patientId) stepData.patientId = patientId;
    }
  }

  /**
   * 단계별 로그 출력
   */
  private logStep(stepData: LocationProcessingStep): void {
    const locationInfo = stepData.location
      ? `위치: ${stepData.location.latitude.toFixed(6)}, ${stepData.location.longitude.toFixed(6)} | 정확도: ${stepData.location.accuracy?.toFixed(1) || 'N/A'}m | 시간: ${stepData.location.timestamp.toISOString()}`
      : '';
    
    const deviceInfo = stepData.deviceId ? `디바이스: ${stepData.deviceId}` : '';
    const patientInfo = stepData.patientId ? `환자: ${stepData.patientId}` : '';
    const durationInfo = stepData.duration !== undefined ? `${stepData.duration}ms` : '';
    const resultIcon = stepData.result === 'success' ? '✅' : stepData.result === 'error' ? '❌' : '⏭️';

    const logMessage = [
      `[위치 처리] ${resultIcon} ${stepData.stepName}`,
      durationInfo && `(${durationInfo})`,
      deviceInfo,
      patientInfo,
      locationInfo,
    ]
      .filter(Boolean)
      .join(' | ');

    if (stepData.result === 'error') {
      console.error(logMessage, stepData.error ? `| 에러: ${stepData.error}` : '');
    } else {
      console.log(logMessage);
    }
  }

  /**
   * 전체 처리 과정 요약 로그 출력
   */
  logSummary(): void {
    const totalDuration = Date.now() - this.startTime;
    const successSteps = this.steps.filter(s => s.result === 'success').length;
    const errorSteps = this.steps.filter(s => s.result === 'error').length;
    const skippedSteps = this.steps.filter(s => s.result === 'skipped').length;

    const latestLocation = this.steps
      .map(s => s.location)
      .filter(Boolean)
      .pop();

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`[위치 처리 요약] 요청 ID: ${this.requestId}`);
    console.log(`총 처리 시간: ${totalDuration}ms`);
    console.log(`단계별 처리:`);
    
    this.steps.forEach(step => {
      const icon = step.result === 'success' ? '✅' : step.result === 'error' ? '❌' : '⏭️';
      const duration = step.duration !== undefined ? `${step.duration}ms` : '진행중';
      console.log(`  ${icon} ${step.stepName}: ${duration}`);
      
      if (step.location) {
        console.log(`    → 위치: ${step.location.latitude.toFixed(6)}, ${step.location.longitude.toFixed(6)}`);
        console.log(`    → 시간: ${step.location.timestamp.toISOString()}`);
      }
      if (step.error) {
        console.log(`    → 에러: ${step.error}`);
      }
    });

    if (latestLocation) {
      console.log(`최종 위치: ${latestLocation.latitude.toFixed(6)}, ${latestLocation.longitude.toFixed(6)}`);
      console.log(`위치 시간: ${latestLocation.timestamp.toISOString()}`);
    }

    console.log(`성공: ${successSteps} | 실패: ${errorSteps} | 건너뜀: ${skippedSteps}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  }

  /**
   * 에러 로그 출력
   */
  logError(step: string, error: Error | string): void {
    const stepData = this.steps.find(s => s.step === step);
    if (stepData) {
      stepData.result = 'error';
      stepData.error = error instanceof Error ? error.message : error;
      stepData.endTime = Date.now();
      stepData.duration = stepData.endTime - stepData.startTime;
      this.logStep(stepData);
    } else {
      console.error(`[위치 처리] ❌ ${step}: ${error instanceof Error ? error.message : error}`);
    }
  }

  /**
   * 단계 건너뛰기
   */
  skipStep(step: string, reason?: string): void {
    const stepData = this.steps.find(s => s.step === step && !s.endTime);
    if (stepData) {
      stepData.result = 'skipped';
      stepData.endTime = Date.now();
      stepData.duration = stepData.endTime - stepData.startTime;
      if (reason) {
        stepData.metadata = { ...stepData.metadata, reason };
      }
      this.logStep(stepData);
    }
  }
}

