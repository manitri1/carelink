import type { LocationData } from '../../types';
import { BaseAdapter } from './base-adapter';

/**
 * Simulator 위치 서비스 어댑터
 * GPS Tracking Simulator의 위치 데이터를 공통 형식으로 변환합니다.
 * 
 * Simulator API 응답 형식:
 * {
 *   simulationId: string,
 *   position: {
 *     deviceId: string,
 *     latitude: number,
 *     longitude: number,
 *     timestamp: number,
 *     speed?: number,
 *     course?: number,
 *     altitude?: number,
 *     accuracy?: number
 *   },
 *   index: number,
 *   totalPoints: number,
 *   progress: number
 * }
 */
export class SimulatorAdapter extends BaseAdapter {
  getServiceName(): string {
    return 'simulator';
  }

  parseLocationData(rawData: any): LocationData {
    // Simulator API 응답 형식 처리
    let position: any;

    if (rawData.position) {
      // Simulator API 응답 형식: { position: { ... }, ... }
      position = rawData.position;
    } else if (rawData.latitude !== undefined && rawData.longitude !== undefined) {
      // 직접 위치 데이터 형식: { latitude, longitude, ... }
      position = rawData;
    } else {
      throw new Error('Invalid Simulator data format: missing position data');
    }

    if (position.latitude === undefined || position.longitude === undefined) {
      throw new Error('Invalid Simulator data format: missing latitude or longitude');
    }

    const location: LocationData = {
      latitude: Number(position.latitude),
      longitude: Number(position.longitude),
      altitude: position.altitude !== undefined ? Number(position.altitude) : undefined,
      accuracy: position.accuracy !== undefined ? Number(position.accuracy) : undefined,
      timestamp: this.parseSimulatorTimestamp(position.timestamp),
      speed: position.speed !== undefined ? Number(position.speed) : undefined,
      heading: this.parseCourse(position.course),
    };

    // 데이터 정규화
    location.altitude = this.normalizeNumber(location.altitude);
    location.accuracy = this.normalizeNumber(location.accuracy, 0);
    location.speed = this.normalizeNumber(location.speed, 0);
    location.heading = this.normalizeNumber(location.heading, 0, 360);

    return location;
  }

  extractDeviceId(rawData: any): string {
    // Simulator API는 position.deviceId 또는 직접 deviceId를 사용
    if (rawData.position?.deviceId) {
      return String(rawData.position.deviceId);
    }
    
    if (rawData.deviceId) {
      return String(rawData.deviceId);
    }

    // Simulator API 응답에 deviceId가 없을 수 있으므로 simulationId 사용
    if (rawData.simulationId) {
      return String(rawData.simulationId);
    }

    throw new Error('Device ID not found in Simulator data');
  }

  extractBatteryLevel(rawData: any): number | undefined {
    // Simulator API는 배터리 정보를 제공하지 않을 수 있음
    // 설정에서 가져온 기본값 사용
    const battery = rawData.batteryLevel ?? rawData.position?.batteryLevel;
    return this.normalizeNumber(battery, 0, 100);
  }

  extractSignalStrength(rawData: any): number | undefined {
    // Simulator는 신호 강도 정보를 제공하지 않음
    return undefined;
  }

  extractIsSimulation(rawData: any): boolean {
    // Simulator는 항상 시뮬레이션 데이터
    return true;
  }

  /**
   * Simulator 타임스탬프 파싱
   * Simulator는 epoch milliseconds를 사용
   */
  private parseSimulatorTimestamp(timestamp: any): Date {
    if (!timestamp) {
      return new Date();
    }

    return this.parseTimestamp(timestamp);
  }

  /**
   * Simulator course (방향) 파싱
   * Simulator는 course를 0-360도로 제공
   */
  private parseCourse(course: any): number | undefined {
    if (course === null || course === undefined) {
      return undefined;
    }

    const courseNum = Number(course);
    if (isNaN(courseNum)) {
      return undefined;
    }

    // 0-360 범위로 정규화
    let normalized = courseNum % 360;
    if (normalized < 0) {
      normalized += 360;
    }

    return normalized;
  }
}

