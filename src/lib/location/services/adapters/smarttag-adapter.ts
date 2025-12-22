import type { LocationData } from '../../types';
import type { SmartTagData } from '../../types';
import { BaseAdapter } from './base-adapter';

/**
 * Smart Tag2 위치 서비스 어댑터
 * SmartThings Smart Tag2의 위치 데이터를 공통 형식으로 변환합니다.
 */
export class SmartTagAdapter extends BaseAdapter {
  getServiceName(): string {
    return 'smarttag';
  }

  parseLocationData(rawData: any): LocationData {
    // SmartTagData 형식 또는 직접 위치 데이터 형식 지원
    let location: LocationData;

    if (rawData.location) {
      // SmartTagData 형식: { deviceId, location: { latitude, longitude, ... }, ... }
      const loc = rawData.location;
      location = {
        latitude: loc.latitude,
        longitude: loc.longitude,
        altitude: loc.altitude,
        accuracy: loc.accuracy,
        timestamp: loc.timestamp 
          ? this.parseTimestamp(loc.timestamp)
          : new Date(),
        speed: loc.speed,
        heading: loc.heading,
      };
    } else if (rawData.latitude !== undefined && rawData.longitude !== undefined) {
      // 직접 위치 데이터 형식: { latitude, longitude, ... }
      location = {
        latitude: rawData.latitude,
        longitude: rawData.longitude,
        altitude: rawData.altitude,
        accuracy: rawData.accuracy,
        timestamp: rawData.timestamp 
          ? this.parseTimestamp(rawData.timestamp)
          : new Date(),
        speed: rawData.speed,
        heading: rawData.heading,
      };
    } else {
      throw new Error('Invalid Smart Tag data format: missing location data');
    }

    // 데이터 정규화
    location.altitude = this.normalizeNumber(location.altitude);
    location.accuracy = this.normalizeNumber(location.accuracy, 0);
    location.speed = this.normalizeNumber(location.speed, 0);
    location.heading = this.normalizeNumber(location.heading, 0, 360);

    return location;
  }

  extractDeviceId(rawData: any): string {
    if (rawData.deviceId) {
      return String(rawData.deviceId);
    }
    
    if (rawData.device_id) {
      return String(rawData.device_id);
    }

    throw new Error('Device ID not found in Smart Tag data');
  }

  extractBatteryLevel(rawData: any): number | undefined {
    const battery = rawData.batteryLevel ?? rawData.battery_level;
    return this.normalizeNumber(battery, 0, 100);
  }

  extractSignalStrength(rawData: any): number | undefined {
    const signal = rawData.signalStrength ?? rawData.signal_strength;
    return this.normalizeNumber(signal);
  }

  extractIsSimulation(rawData: any): boolean {
    return rawData.isSimulation ?? rawData.is_simulation ?? false;
  }
}

