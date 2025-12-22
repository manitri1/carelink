/**
 * 위치 데이터 처리 이력 저장소
 * 외부에서 들어오는 데이터 처리 과정을 메모리에 저장하여
 * 트래킹 테스트 화면에서 실시간으로 모니터링할 수 있도록 합니다.
 */

import { EventEmitter } from 'events';
import type { LocationProcessingStep } from './location-logger';

export interface ProcessingHistoryItem {
  id: string;
  requestId: string;
  deviceId: string;
  patientId?: string;
  timestamp: Date;
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    altitude?: number;
    timestamp: Date;
  };
  steps: {
    step: string;
    status: 'pending' | 'processing' | 'completed' | 'error';
    duration?: number;
    error?: string;
  }[];
  result: {
    broadcasted: boolean;
    saved: boolean;
    locationLogId?: string;
    error?: string;
  };
  totalDuration?: number;
}

class ProcessingHistoryStore extends EventEmitter {
  private history: Map<string, ProcessingHistoryItem[]> = new Map(); // deviceId -> history[]
  private maxHistoryPerDevice = 100; // 디바이스당 최대 저장 개수

  constructor() {
    super();
    this.setMaxListeners(100); // 이벤트 리스너 제한 설정
  }

  /**
   * 처리 이력 추가
   */
  addHistory(deviceId: string, item: ProcessingHistoryItem): void {
    if (!this.history.has(deviceId)) {
      this.history.set(deviceId, []);
    }

    const deviceHistory = this.history.get(deviceId)!;
    deviceHistory.unshift(item); // 최신 데이터를 맨 앞에 추가

    // 최대 개수 제한
    if (deviceHistory.length > this.maxHistoryPerDevice) {
      deviceHistory.splice(this.maxHistoryPerDevice);
    }

    // 이벤트 발생: 처리 이력이 추가되었음을 알림
    this.emit(`device:${deviceId}`, item);
    this.emit('history_added', { deviceId, item });
  }

  /**
   * 특정 디바이스의 처리 이력 조회
   */
  getHistory(deviceId: string, limit: number = 10): ProcessingHistoryItem[] {
    const deviceHistory = this.history.get(deviceId) || [];
    return deviceHistory.slice(0, limit);
  }

  /**
   * 특정 디바이스의 최신 처리 이력 조회
   */
  getLatestHistory(deviceId: string): ProcessingHistoryItem | null {
    const deviceHistory = this.history.get(deviceId) || [];
    return deviceHistory[0] || null;
  }

  /**
   * 특정 디바이스의 처리 통계 조회
   */
  getStatistics(deviceId: string, timeWindowMs: number = 60000): {
    total: number;
    success: number;
    failed: number;
    averageDuration?: number;
    ratePerMinute?: number;
    lastProcessed?: Date;
  } {
    const deviceHistory = this.history.get(deviceId) || [];
    const now = Date.now();
    const windowStart = now - timeWindowMs;

    const recentHistory = deviceHistory.filter(
      item => item.timestamp.getTime() >= windowStart
    );

    const success = recentHistory.filter(
      item => item.result.broadcasted && !item.result.error
    ).length;

    const failed = recentHistory.filter(
      item => item.result.error || (!item.result.broadcasted && !item.result.saved)
    ).length;

    const durations = recentHistory
      .filter(item => item.totalDuration !== undefined)
      .map(item => item.totalDuration!);

    const averageDuration = durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : undefined;

    const ratePerMinute = recentHistory.length > 0
      ? Math.round((recentHistory.length / timeWindowMs) * 60000)
      : undefined;

    const lastProcessed = deviceHistory.length > 0
      ? deviceHistory[0].timestamp
      : undefined;

    return {
      total: recentHistory.length,
      success,
      failed,
      averageDuration,
      ratePerMinute,
      lastProcessed,
    };
  }

  /**
   * 특정 디바이스의 현재 처리 중인 단계 조회
   */
  getCurrentProcessing(deviceId: string): {
    deviceId: string;
    timestamp: Date;
    currentStep: string;
    steps: {
      step: string;
      status: 'pending' | 'processing' | 'completed' | 'error';
      duration?: number;
      error?: string;
    }[];
  } | null {
    const latest = this.getLatestHistory(deviceId);
    if (!latest) {
      return null;
    }

    // 아직 완료되지 않은 단계가 있는지 확인
    const processingStep = latest.steps.find(
      step => step.status === 'processing'
    );

    if (!processingStep) {
      // 모든 단계가 완료되었거나 에러가 발생한 경우
      return null;
    }

    return {
      deviceId: latest.deviceId,
      timestamp: latest.timestamp,
      currentStep: processingStep.step,
      steps: latest.steps,
    };
  }

  /**
   * 오래된 이력 정리 (선택적)
   */
  cleanup(maxAgeMs: number = 3600000): void { // 기본 1시간
    const now = Date.now();
    for (const [deviceId, history] of this.history.entries()) {
      const filtered = history.filter(
        item => (now - item.timestamp.getTime()) < maxAgeMs
      );
      this.history.set(deviceId, filtered);
    }
  }
}

// 싱글톤 인스턴스
export const processingHistoryStore = new ProcessingHistoryStore();

