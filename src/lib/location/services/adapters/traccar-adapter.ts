import type { LocationData } from '../../types';
import { BaseAdapter } from './base-adapter';

/**
 * Traccar 위치 서비스 어댑터
 * Traccar GPS 추적 플랫폼의 위치 데이터를 공통 형식으로 변환합니다.
 * 
 * Traccar 데이터 형식 참고:
 * - Webhook: { deviceId, latitude, longitude, speed, course, fixTime, ... }
 * - REST API: { id, deviceId, latitude, longitude, speed, course, fixTime, ... }
 */
export class TraccarAdapter extends BaseAdapter {
  getServiceName(): string {
    return 'traccar';
  }

  parseLocationData(rawData: any): LocationData {
    // Traccar는 latitude, longitude를 직접 제공
    if (rawData.latitude === undefined || rawData.longitude === undefined) {
      throw new Error('Invalid Traccar data format: missing latitude or longitude');
    }

    const location: LocationData = {
      latitude: Number(rawData.latitude),
      longitude: Number(rawData.longitude),
      altitude: rawData.altitude !== undefined ? Number(rawData.altitude) : undefined,
      accuracy: rawData.accuracy !== undefined ? Number(rawData.accuracy) : undefined,
      timestamp: this.parseTraccarTimestamp(rawData),
      speed: rawData.speed !== undefined ? Number(rawData.speed) : undefined,
      heading: this.parseCourse(rawData.course),
    };

    // 데이터 정규화
    location.altitude = this.normalizeNumber(location.altitude);
    location.accuracy = this.normalizeNumber(location.accuracy, 0);
    location.speed = this.normalizeNumber(location.speed, 0);
    location.heading = this.normalizeNumber(location.heading, 0, 360);

    return location;
  }

  extractDeviceId(rawData: any): string {
    // Traccar는 deviceId 또는 device.id를 사용
    if (rawData.deviceId) {
      return String(rawData.deviceId);
    }
    
    if (rawData.device?.id) {
      return String(rawData.device.id);
    }

    if (rawData.device_id) {
      return String(rawData.device_id);
    }

    throw new Error('Device ID not found in Traccar data');
  }

  extractBatteryLevel(rawData: any): number | undefined {
    // Traccar는 batteryLevel 또는 battery를 사용
    const battery = rawData.batteryLevel ?? rawData.battery;
    return this.normalizeNumber(battery, 0, 100);
  }

  extractSignalStrength(rawData: any): number | undefined {
    // Traccar는 rssi 또는 signalStrength를 사용
    const signal = rawData.rssi ?? rawData.signalStrength;
    return this.normalizeNumber(signal);
  }

  extractIsSimulation(rawData: any): boolean {
    // Traccar는 실제 GPS 데이터이므로 기본적으로 false
    return rawData.isSimulation ?? rawData.is_simulation ?? false;
  }

  /**
   * Traccar 타임스탬프 파싱
   * Traccar는 fixTime 필드를 사용하며, ISO 8601 문자열 또는 Unix timestamp 형식
   */
  private parseTraccarTimestamp(rawData: any): Date {
    // fixTime 우선, 없으면 serverTime, 없으면 현재 시간
    const timestamp = rawData.fixTime ?? rawData.serverTime ?? rawData.timestamp;
    
    if (!timestamp) {
      return new Date();
    }

    return this.parseTimestamp(timestamp);
  }

  /**
   * Traccar course (방향) 파싱
   * Traccar는 course를 0-360도로 제공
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

