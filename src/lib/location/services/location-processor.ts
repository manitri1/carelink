import type { LocationData, SmartTagData, LocationLog } from '../types';
import type { ILocationService, LocationProcessResult } from './location-service.interface';
import { saveLocationData } from '../db';
import { SmartTagAdapter } from './adapters/smarttag-adapter';
import { TraccarAdapter } from './adapters/traccar-adapter';
import { SimulatorAdapter } from './adapters/simulator-adapter';
import type { LocationServiceProvider } from './location-service.interface';
import type { LocationLogger } from '../utils/location-logger';

/**
 * 위치 데이터 프로세서
 * 어댑터를 선택하고 위치 데이터를 처리하여 DB에 저장합니다.
 */
export class LocationProcessor {
  private adapters: Map<string, ILocationService>;

  constructor() {
    // 어댑터 등록
    this.adapters = new Map();
    this.adapters.set('smarttag', new SmartTagAdapter());
    this.adapters.set('traccar', new TraccarAdapter());
    this.adapters.set('simulator', new SimulatorAdapter());
  }

  /**
   * 위치 데이터 파싱만 수행 (DB 저장 안 함)
   * 실시간 모드에서 사용
   * @param rawData - 원시 위치 데이터
   * @param serviceProvider - 서비스 제공자
   * @param logger - 로거 (선택사항)
   * @returns 파싱된 위치 데이터 (LocationLog 형식) 및 deviceId
   */
  parseLocationDataOnly(
    rawData: any,
    serviceProvider?: LocationServiceProvider,
    logger?: LocationLogger
  ): { location: LocationLog; deviceId: string } | null {
    try {
      const provider = serviceProvider || this.detectServiceProvider(rawData);
      const adapter = this.adapters.get(provider);

      if (!adapter) {
        throw new Error(`Unsupported location service provider: ${provider}`);
      }

      const deviceId = adapter.extractDeviceId(rawData);
      if (!deviceId) {
        throw new Error('Device ID not found in location data');
      }

      const locationData = adapter.parseLocationData(rawData);

      if (!adapter.validateLocationData(locationData)) {
        throw new Error('Invalid location data');
      }

      const batteryLevel = adapter.extractBatteryLevel(rawData) ?? 0;
      const signalStrength = adapter.extractSignalStrength(rawData);
      const isSimulation = adapter.extractIsSimulation(rawData);

      // LocationLog 형식으로 변환 (DB 저장 없이)
      const location: LocationLog = {
        id: `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // 임시 ID
        patientId: '', // 나중에 채워짐
        deviceId,
        latitude: locationData.latitude,
        longitude: locationData.longitude,
        altitude: locationData.altitude,
        accuracy: locationData.accuracy,
        speed: locationData.speed,
        heading: locationData.heading,
        batteryLevel,
        signalStrength,
        timestamp: locationData.timestamp || new Date(),
        createdAt: new Date(),
        isSimulation,
      };

      if (logger) {
        logger.updateLocation('parse', {
          latitude: location.latitude,
          longitude: location.longitude,
          accuracy: location.accuracy,
          speed: location.speed,
          altitude: location.altitude,
          timestamp: location.timestamp,
        });
      }

      return { location, deviceId };
    } catch (error) {
      if (logger) {
        logger.logError('parse', error instanceof Error ? error : new Error('Unknown error'));
      }
      return null;
    }
  }

  /**
   * 위치 데이터 처리
   * @param rawData - 원시 위치 데이터
   * @param serviceProvider - 서비스 제공자 (선택사항, 자동 감지 가능)
   * @param logger - 로거 (선택사항)
   * @returns 처리 결과
   */
  async processLocationData(
    rawData: any,
    serviceProvider?: LocationServiceProvider,
    logger?: LocationLogger
  ): Promise<LocationProcessResult> {
    try {
      // 서비스 제공자 선택
      const provider = serviceProvider || this.detectServiceProvider(rawData);
      const adapter = this.adapters.get(provider);

      if (!adapter) {
        throw new Error(`Unsupported location service provider: ${provider}`);
      }

      // deviceId 추출
      const deviceId = adapter.extractDeviceId(rawData);
      if (!deviceId) {
        throw new Error('Device ID not found in location data');
      }

      // 위치 데이터 파싱
      const locationData = adapter.parseLocationData(rawData);

      // 위치 데이터 검증
      if (!adapter.validateLocationData(locationData)) {
        throw new Error('Invalid location data');
      }

      // 배터리 레벨 및 기타 정보 추출
      const batteryLevel = adapter.extractBatteryLevel(rawData) ?? 0;
      const signalStrength = adapter.extractSignalStrength(rawData);
      const isSimulation = adapter.extractIsSimulation(rawData);

      // SmartTagData 형식으로 변환 (기존 saveLocationData와 호환)
      const smartTagData: SmartTagData = {
        deviceId,
        location: locationData,
        batteryLevel,
        signalStrength,
        isSimulation,
      };

      // 디버깅: 저장 전 데이터 확인
      if (process.env.NODE_ENV === 'development') {
        console.log('[Location Processor] 위치 데이터 저장 시도:', {
          deviceId,
          location: {
            latitude: locationData.latitude,
            longitude: locationData.longitude,
            timestamp: locationData.timestamp,
          },
          isSimulation,
        });
      }

      // DB 저장
      let locationLog: LocationLog;
      try {
        locationLog = await saveLocationData(smartTagData, logger);
        
        // 디버깅: 저장 후 확인
        if (process.env.NODE_ENV === 'development') {
          console.log('[Location Processor] 위치 데이터 저장 완료:', {
            locationLogId: locationLog.id,
            patientId: locationLog.patientId,
            deviceId: locationLog.deviceId,
          });
        }
      } catch (error) {
        // 저장 실패 시 상세 로깅
        const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
        console.error('[Location Processor] 위치 데이터 저장 실패:', {
          error: errorMessage,
          deviceId: smartTagData.deviceId,
          location: {
            latitude: locationData.latitude,
            longitude: locationData.longitude,
          },
        });
        if (logger) {
          logger.logError('db_save', error instanceof Error ? error : new Error(errorMessage));
        }
        throw error;
      }

      if (logger) {
        logger.updateLocation('db_save', {
          latitude: locationLog.latitude,
          longitude: locationLog.longitude,
          accuracy: locationLog.accuracy,
          speed: locationLog.speed,
          altitude: locationLog.altitude,
          timestamp: locationLog.timestamp,
        });
      }

      return {
        success: true,
        locationLogId: locationLog.id,
        serviceName: adapter.getServiceName(),
      };
    } catch (error) {
      if (logger) {
        logger.logError('db_save', error instanceof Error ? error : new Error('Unknown error'));
      }
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        serviceName: serviceProvider || 'unknown',
      };
    }
  }

  /**
   * 서비스 제공자 자동 감지
   * 데이터 형식을 분석하여 적절한 어댑터를 선택합니다.
   */
  private detectServiceProvider(rawData: any): LocationServiceProvider {
    // Simulator 형식 감지
    // Simulator는 position 객체 내부에 좌표를 포함하고 simulationId 또는 index를 가짐
    if (
      (rawData.position !== undefined && rawData.position.latitude !== undefined) ||
      (rawData.simulationId !== undefined) ||
      (rawData.index !== undefined && rawData.totalPoints !== undefined)
    ) {
      return 'simulator';
    }

    // Traccar 형식 감지
    // Traccar는 fixTime, deviceId, latitude, longitude를 직접 제공
    if (
      (rawData.fixTime !== undefined || rawData.serverTime !== undefined) &&
      (rawData.deviceId !== undefined || rawData.device?.id !== undefined) &&
      rawData.latitude !== undefined &&
      rawData.longitude !== undefined
    ) {
      return 'traccar';
    }

    // Smart Tag 형식 감지
    // Smart Tag는 location 객체 내부에 좌표를 포함
    if (
      (rawData.location?.latitude !== undefined && rawData.location?.longitude !== undefined) ||
      (rawData.latitude !== undefined && rawData.longitude !== undefined && rawData.deviceId)
    ) {
      return 'smarttag';
    }

    // 기본값: Smart Tag (하위 호환성)
    return 'smarttag';
  }

  /**
   * 특정 어댑터 가져오기
   */
  getAdapter(serviceProvider: LocationServiceProvider): ILocationService | undefined {
    return this.adapters.get(serviceProvider);
  }

  /**
   * 지원되는 서비스 제공자 목록 반환
   */
  getSupportedProviders(): string[] {
    return Array.from(this.adapters.keys());
  }
}

// 싱글톤 인스턴스 (선택사항)
let processorInstance: LocationProcessor | null = null;

/**
 * LocationProcessor 싱글톤 인스턴스 가져오기
 */
export function getLocationProcessor(): LocationProcessor {
  if (!processorInstance) {
    processorInstance = new LocationProcessor();
  }
  return processorInstance;
}

