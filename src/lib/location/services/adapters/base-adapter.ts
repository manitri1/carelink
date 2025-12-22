import type { LocationData } from '../../types';
import type { ILocationService } from '../location-service.interface';

/**
 * 위치 서비스 어댑터의 기본 구현 클래스
 * 공통 로직을 제공하며, 각 서비스별 어댑터는 이를 상속받아 구현합니다.
 */
export abstract class BaseAdapter implements ILocationService {
  /**
   * 서비스 이름 (하위 클래스에서 구현)
   */
  abstract getServiceName(): string;

  /**
   * 원시 데이터를 LocationData로 파싱 (하위 클래스에서 구현)
   */
  abstract parseLocationData(rawData: any): LocationData;

  /**
   * deviceId 추출 (하위 클래스에서 구현)
   */
  abstract extractDeviceId(rawData: any): string;

  /**
   * 배터리 레벨 추출 (하위 클래스에서 구현)
   */
  abstract extractBatteryLevel(rawData: any): number | undefined;

  /**
   * 신호 강도 추출 (하위 클래스에서 구현)
   */
  abstract extractSignalStrength(rawData: any): number | undefined;

  /**
   * 시뮬레이션 여부 추출 (하위 클래스에서 구현)
   */
  abstract extractIsSimulation(rawData: any): boolean;

  /**
   * 위치 데이터 유효성 검증 (공통 로직)
   */
  validateLocationData(data: LocationData): boolean {
    // 위도 검증 (-90 ~ 90)
    if (typeof data.latitude !== 'number' || 
        isNaN(data.latitude) || 
        data.latitude < -90 || 
        data.latitude > 90) {
      return false;
    }

    // 경도 검증 (-180 ~ 180)
    if (typeof data.longitude !== 'number' || 
        isNaN(data.longitude) || 
        data.longitude < -180 || 
        data.longitude > 180) {
      return false;
    }

    // 타임스탬프 검증
    if (!(data.timestamp instanceof Date) || isNaN(data.timestamp.getTime())) {
      return false;
    }

    // 정확도 검증 (0 이상)
    if (data.accuracy !== undefined && 
        (typeof data.accuracy !== 'number' || data.accuracy < 0)) {
      return false;
    }

    // 속도 검증 (0 이상)
    if (data.speed !== undefined && 
        (typeof data.speed !== 'number' || data.speed < 0)) {
      return false;
    }

    // 방향 검증 (0 ~ 360)
    if (data.heading !== undefined && 
        (typeof data.heading !== 'number' || data.heading < 0 || data.heading > 360)) {
      return false;
    }

    return true;
  }

  /**
   * 타임스탬프 문자열을 Date 객체로 변환 (유틸리티)
   */
  protected parseTimestamp(timestamp: string | number | Date): Date {
    if (timestamp instanceof Date) {
      return timestamp;
    }
    
    if (typeof timestamp === 'number') {
      // Unix timestamp (초 또는 밀리초)
      return new Date(timestamp > 10000000000 ? timestamp : timestamp * 1000);
    }
    
    // ISO 8601 문자열
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) {
      throw new Error(`Invalid timestamp format: ${timestamp}`);
    }
    
    return date;
  }

  /**
   * 숫자 값 정규화 (유틸리티)
   */
  protected normalizeNumber(value: any, min?: number, max?: number): number | undefined {
    if (value === null || value === undefined) {
      return undefined;
    }
    
    const num = typeof value === 'number' ? value : parseFloat(value);
    
    if (isNaN(num)) {
      return undefined;
    }
    
    if (min !== undefined && num < min) {
      return min;
    }
    
    if (max !== undefined && num > max) {
      return max;
    }
    
    return num;
  }
}

