/**
 * Simulator 관련 타입 정의
 */

export interface SimulatorStatus {
  deviceId: string;
  isPolling: boolean;
  lastPollTime?: Date;
  simulatorStatus?: 'playing' | 'paused' | 'stopped';
  error?: string;
}

export interface SimulatorPollingState {
  deviceId: string;
  isActive: boolean;
  lastPollTime: number;
  errorCount: number;
  lastError?: string;
}

