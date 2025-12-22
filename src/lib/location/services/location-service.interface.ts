import type { LocationData } from '../types';

/**
 * 위치 서비스 어댑터의 공통 인터페이스
 * 각 위치 서비스(Smart Tag2, Traccar 등)는 이 인터페이스를 구현해야 합니다.
 */
export interface ILocationService {
  /**
   * 원시 위치 데이터를 공통 LocationData 형식으로 파싱
   * @param rawData - 위치 서비스에서 수신한 원시 데이터
   * @returns 파싱된 LocationData 객체
   */
  parseLocationData(rawData: any): LocationData;

  /**
   * 위치 데이터의 유효성 검증
   * @param data - 검증할 LocationData 객체
   * @returns 검증 결과
   */
  validateLocationData(data: LocationData): boolean;

  /**
   * 서비스 이름 반환
   * @returns 서비스 식별자 (예: 'smarttag', 'traccar')
   */
  getServiceName(): string;

  /**
   * 원시 데이터에서 deviceId 추출
   * @param rawData - 위치 서비스에서 수신한 원시 데이터
   * @returns deviceId 문자열
   */
  extractDeviceId(rawData: any): string;

  /**
   * 원시 데이터에서 배터리 레벨 추출
   * @param rawData - 위치 서비스에서 수신한 원시 데이터
   * @returns 배터리 레벨 (0-100) 또는 undefined
   */
  extractBatteryLevel(rawData: any): number | undefined;

  /**
   * 원시 데이터에서 신호 강도 추출
   * @param rawData - 위치 서비스에서 수신한 원시 데이터
   * @returns 신호 강도 또는 undefined
   */
  extractSignalStrength(rawData: any): number | undefined;

  /**
   * 원시 데이터에서 시뮬레이션 여부 추출
   * @param rawData - 위치 서비스에서 수신한 원시 데이터
   * @returns 시뮬레이션 여부 (기본값: false)
   */
  extractIsSimulation(rawData: any): boolean;
}

/**
 * 위치 서비스 제공자 타입
 */
export type LocationServiceProvider = 'smarttag' | 'traccar' | 'simulator';

/**
 * 위치 데이터 처리 결과
 */
export interface LocationProcessResult {
  success: boolean;
  locationLogId?: string;
  error?: string;
  serviceName: string;
}

