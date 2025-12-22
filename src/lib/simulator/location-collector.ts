import { findDevicesByLocationServiceProvider } from '../location/db';
import type { Device } from '../location/types';
import type { SimulatorPollingState } from './types';

/**
 * Simulator 위치 수집 서비스
 * Simulator를 사용하는 디바이스의 위치 데이터를 주기적으로 수집합니다.
 */

// 폴링 상태 저장 (메모리 기반, 향후 Redis로 전환 가능)
const pollingStates = new Map<string, SimulatorPollingState>();
const pollingIntervals = new Map<string, NodeJS.Timeout>();

// Simulator API 기본 URL
// localhost:3010에서 실행 중인 시뮬레이터를 사용하는 경우 환경 변수로 설정
// 예: SIMULATOR_API_URL=http://localhost:3010
const SIMULATOR_API_URL = process.env.SIMULATOR_API_URL || 'http://localhost:3010';
const DEFAULT_POLLING_INTERVAL = parseInt(process.env.SIMULATOR_POLLING_INTERVAL || '5', 10) * 1000;
const MAX_RETRIES = parseInt(process.env.SIMULATOR_MAX_RETRIES || '3', 10);
const RETRY_DELAY = parseInt(process.env.SIMULATOR_RETRY_DELAY || '1000', 10);

// CareLink 내부 API URL (location-collector에서 /api/location/receive 호출 시 사용)
// 서버 내부 호출이므로 기본값은 localhost:3000
// 환경 변수로 설정 가능: CARE_LINK_API_URL=http://localhost:3000
const CARE_LINK_API_URL = process.env.CARE_LINK_API_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

/**
 * Simulator에서 위치 데이터 조회
 */
async function fetchSimulatorPosition(
  deviceId: string,
  simulationId: string
): Promise<any> {
  
  // localhost:3010의 시뮬레이터 API 경로 시도 (http://localhost:3010/api/simulation/position 우선)
  const possiblePaths = [
    `${SIMULATOR_API_URL}/api/simulation/position`,  // 실제 시뮬레이터 엔드포인트
    `${SIMULATOR_API_URL}/simulation/position`,
    `${SIMULATOR_API_URL}/api/position`,
    `${SIMULATOR_API_URL}/position`,
  ];

  let lastError: Error | null = null;
  let lastResponseStatus: number | null = null;
  
  for (const basePath of possiblePaths) {
    try {
      const url = `${basePath}?deviceId=${encodeURIComponent(deviceId)}&id=${encodeURIComponent(simulationId)}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      lastResponseStatus = response.status;

      if (response.ok) {
        const data = await response.json();
        return data;
      }
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      continue;
    }
  }

  // 모든 경로 실패 시 에러 throw
  throw new Error(`Simulator API error: 모든 경로 실패. 마지막 에러: ${lastError?.message || 'Unknown error'}`);
}

/**
 * 특정 디바이스의 위치 데이터 수집
 * 
 * 개선: /api/location/receive API를 통해 데이터 전송
 * 이렇게 하면 실시간/저장 모드 로직이 자동으로 적용됨
 */
async function collectLocationForDevice(device: Device): Promise<void> {
  const deviceId = device.deviceId;
  const config = device.simulatorConfig;
  const simulationId = config?.simulationId || 'default';

  try {
    // Simulator API에서 위치 데이터 조회
    const response = await fetchSimulatorPosition(deviceId, simulationId);

    if (!response.success || !response.data?.position) {
      throw new Error('No position data in Simulator response');
    }

    // /api/location/receive API를 통해 데이터 전송
    // 이렇게 하면 실시간/저장 모드 로직이 자동으로 적용됨
    const locationData = {
      ...response.data,
      deviceId: deviceId, // deviceId 명시적으로 설정
      batteryLevel: config?.batteryLevel ?? device.batteryLevel,
    };

    // 내부 API 호출 (서버 내부이므로 절대 URL 사용)
    const apiUrl = `${CARE_LINK_API_URL}/api/location/receive`;

    const apiResponse = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Location-Service-Provider': 'simulator',
      },
      body: JSON.stringify(locationData),
    });

    if (!apiResponse.ok) {
      const errorData = await apiResponse.json().catch(() => ({}));
      throw new Error(
        `Failed to send location data: ${apiResponse.status} - ${errorData.error || 'Unknown error'}`
      );
    }

    // 폴링 상태 업데이트
    const state = pollingStates.get(deviceId);
    if (state) {
      state.lastPollTime = Date.now();
      state.errorCount = 0;
      state.lastError = undefined;
    }
  } catch (error) {

    // 에러 카운트 증가
    const state = pollingStates.get(deviceId);
    if (state) {
      state.errorCount += 1;
      state.lastError = error instanceof Error ? error.message : 'Unknown error';

      // 최대 재시도 횟수 초과 시 폴링 중지
      if (state.errorCount >= MAX_RETRIES) {
        stopPollingForDevice(deviceId);
      }
    }
  }
}

/**
 * 특정 디바이스의 폴링 시작
 */
export function startPollingForDevice(device: Device): void {
  const deviceId = device.deviceId;
  const config = device.simulatorConfig;
  const pollingInterval = (config?.pollingInterval || DEFAULT_POLLING_INTERVAL / 1000) * 1000;

  // 이미 폴링 중이면 중지
  if (pollingIntervals.has(deviceId)) {
    stopPollingForDevice(deviceId);
  }

  // 폴링 상태 초기화
  pollingStates.set(deviceId, {
    deviceId,
    isActive: true,
    lastPollTime: Date.now(),
    errorCount: 0,
  });

  // 즉시 한 번 수집
  collectLocationForDevice(device).catch(() => {
    // 에러는 collectLocationForDevice 내부에서 처리됨
  });

  // 주기적으로 수집
  const interval = setInterval(() => {
    collectLocationForDevice(device).catch(() => {
      // 에러는 collectLocationForDevice 내부에서 처리됨
    });
  }, pollingInterval);

  pollingIntervals.set(deviceId, interval);
}

/**
 * 특정 디바이스의 폴링 중지
 */
export function stopPollingForDevice(deviceId: string): void {
  const interval = pollingIntervals.get(deviceId);
  if (interval) {
    clearInterval(interval);
    pollingIntervals.delete(deviceId);
  }

  const state = pollingStates.get(deviceId);
  if (state) {
    state.isActive = false;
  }

  console.log(`[Simulator Collector] Stopped polling for device ${deviceId}`);
}

/**
 * 모든 Simulator 디바이스의 폴링 시작
 */
export async function startPollingForAllDevices(): Promise<void> {
  try {
    const devices = await findDevicesByLocationServiceProvider('simulator');
    
    console.log(`[Simulator Collector] Found ${devices.length} Simulator devices`);

    for (const device of devices) {
      if (device.isActive) {
        const config = device.simulatorConfig;
        if (config?.autoStart !== false) {
          startPollingForDevice(device);
        }
      }
    }
  } catch (error) {
    console.error('[Simulator Collector] Error starting polling for all devices:', error);
  }
}

/**
 * 특정 디바이스의 폴링 상태 조회
 */
export function getPollingStatus(deviceId: string): SimulatorPollingState | undefined {
  return pollingStates.get(deviceId);
}

/**
 * 모든 폴링 중지
 */
export function stopAllPolling(): void {
  for (const deviceId of pollingIntervals.keys()) {
    stopPollingForDevice(deviceId);
  }
}

