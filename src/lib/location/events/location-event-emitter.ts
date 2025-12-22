import { EventEmitter } from 'events';
import type { LocationLog } from '@/lib/location/types';

/**
 * 위치 데이터 이벤트 브로드캐스팅 시스템
 * 싱글톤 패턴으로 구현하여 서버 전역에서 사용
 */
class LocationEventEmitter extends EventEmitter {
  private static instance: LocationEventEmitter;

  private constructor() {
    super();
    // 이벤트 리스너 제한 설정 (메모리 누수 방지)
    this.setMaxListeners(100);
  }

  static getInstance(): LocationEventEmitter {
    if (!LocationEventEmitter.instance) {
      LocationEventEmitter.instance = new LocationEventEmitter();
    }
    return LocationEventEmitter.instance;
  }

  /**
   * 환자별 위치 데이터 이벤트 발생
   * @param patientId - 환자 ID
   * @param location - 위치 데이터
   */
  emitLocation(patientId: string, location: LocationLog): void {
    this.emit(`patient:${patientId}`, location);
    console.log(`[LocationEventEmitter] 위치 데이터 브로드캐스트: patientId=${patientId}`);
  }

  /**
   * 디바이스별 위치 데이터 이벤트 발생 (환자 ID 변환 필요)
   * @param deviceId - 디바이스 ID
   * @param location - 위치 데이터
   */
  async emitLocationByDevice(deviceId: string, location: LocationLog): Promise<void> {
    // 디바이스 ID로 환자 ID 조회
    const { findDeviceByDeviceId } = await import('@/lib/location/db');
    const device = await findDeviceByDeviceId(deviceId);
    
    if (device && device.patientId) {
      this.emitLocation(device.patientId, location);
    } else {
      console.warn(`[LocationEventEmitter] 디바이스를 찾을 수 없음: ${deviceId}`);
    }
  }
}

export const locationEventEmitter = LocationEventEmitter.getInstance();

