import { NextRequest, NextResponse } from 'next/server';
import { getLocationProcessor } from '@/lib/location/services/location-processor';
import { locationEventEmitter } from '@/lib/location/events/location-event-emitter';
import { findDeviceByDeviceId, findPatientById } from '@/lib/location/db';
import type { LocationServiceProvider } from '@/lib/location/services/location-service.interface';
import { LocationLogger } from '@/lib/location/utils/location-logger';
import { processingHistoryStore } from '@/lib/location/utils/processing-history-store';
import { publishLocationReceivedEvent } from '@/lib/microservices/event-publisher';

/**
 * 통합 위치 데이터 수신 API
 * 다양한 위치 서비스(Smart Tag2, Traccar 등)의 데이터를 수신합니다.
 * 
 * 서비스 타입은 다음 방법으로 지정할 수 있습니다:
 * 1. X-Location-Service-Provider 헤더 (예: "smarttag", "traccar")
 * 2. 자동 감지 (데이터 형식 분석)
 * 3. 환경 변수 LOCATION_SERVICE_PROVIDER (기본값)
 * 
 * 처리 흐름:
 * 1. 데이터 파싱 (저장 전)
 * 2. 실시간 이벤트 브로드캐스트 (모든 모드)
 * 3. 저장 모드 확인 후 조건부 DB 저장
 */

/**
 * CORS 헤더 생성 함수
 */
function getCorsHeaders(origin?: string | null): Headers {
  const headers = new Headers();
  
  // 허용할 Origin 목록 (개발 환경에서는 모든 Origin 허용)
  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? (process.env.ALLOWED_ORIGINS?.split(',') || [])
    : ['*'];
  
  // Origin이 허용 목록에 있거나 개발 환경이면 허용
  if (process.env.NODE_ENV === 'development' || allowedOrigins.includes('*') || (origin && allowedOrigins.includes(origin))) {
    headers.set('Access-Control-Allow-Origin', origin || '*');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Location-Service-Provider, Authorization');
    headers.set('Access-Control-Max-Age', '86400'); // 24시간
  }
  
  return headers;
}

/**
 * OPTIONS 요청 처리 (CORS preflight)
 */
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin');
  const headers = getCorsHeaders(origin);
  
  console.log('[Location Receive API] OPTIONS 요청 (CORS preflight):', {
    origin,
    method: request.method,
  });
  
  return new NextResponse(null, {
    status: 204,
    headers,
  });
}

export async function POST(request: NextRequest) {
  const logger = new LocationLogger();
  const origin = request.headers.get('origin');
  
  // POST 요청 시작 로그 (가장 먼저 출력)
  console.log('[Location Receive API] ========================================');
  console.log('[Location Receive API] POST 요청 수신 시작');
  console.log('[Location Receive API] Origin:', origin);
  console.log('[Location Receive API] Method:', request.method);
  console.log('[Location Receive API] URL:', request.url);
  console.log('[Location Receive API] Headers:', {
    'Content-Type': request.headers.get('Content-Type'),
    'X-Location-Service-Provider': request.headers.get('X-Location-Service-Provider'),
    'User-Agent': request.headers.get('User-Agent'),
  });
  
  try {
    // 1단계: 수신
    logger.startStep('receive', '1. 수신');
    console.log('[Location Receive API] 요청 본문 읽기 시작...');
    const body = await request.json();
    console.log('[Location Receive API] 요청 본문 읽기 완료:', {
      hasBody: !!body,
      bodyKeys: body ? Object.keys(body) : [],
      deviceId: body?.deviceId || body?.position?.deviceId,
    });
    logger.completeStep('receive', 'success');
    
    console.log('[Location Receive API] POST 요청 수신:', {
      origin,
      hasBody: !!body,
      serviceProvider: request.headers.get('X-Location-Service-Provider'),
    });
    
    const serviceProviderHeader = request.headers.get('X-Location-Service-Provider');
    const serviceProvider: LocationServiceProvider | undefined = 
      serviceProviderHeader && (serviceProviderHeader === 'smarttag' || serviceProviderHeader === 'traccar' || serviceProviderHeader === 'simulator')
        ? serviceProviderHeader as LocationServiceProvider
        : undefined;

    // 2단계: 서비스 제공자 감지
    logger.startStep('detect_provider', '2. 서비스 제공자 감지', { 
      header: serviceProviderHeader,
      detected: serviceProvider || 'auto-detect'
    });
    logger.completeStep('detect_provider', 'success', undefined, { provider: serviceProvider || 'auto-detect' });

    const processor = getLocationProcessor();
    
    // 3단계: 데이터 파싱
    logger.startStep('parse', '3. 데이터 파싱');
    const parsedResult = processor.parseLocationDataOnly(body, serviceProvider, logger);
    
    if (!parsedResult) {
      logger.logError('parse', 'Failed to parse location data');
      logger.logSummary();
      const headers = getCorsHeaders(origin);
      return NextResponse.json(
        { error: 'Failed to parse location data' },
        { 
          status: 400,
          headers,
        }
      );
    }

    const { location: parsedLocation, deviceId } = parsedResult;
    logger.completeStep('parse', 'success', {
      latitude: parsedLocation.latitude,
      longitude: parsedLocation.longitude,
      accuracy: parsedLocation.accuracy,
      speed: parsedLocation.speed,
      altitude: parsedLocation.altitude,
      timestamp: parsedLocation.timestamp,
    }, { deviceId, isSimulation: parsedLocation.isSimulation });
    logger.updateDeviceInfo('parse', deviceId);

    // 4단계: 디바이스 조회
    logger.startStep('device_lookup', '4. 디바이스 조회');
    const device = await findDeviceByDeviceId(deviceId);
    if (!device) {
      logger.logError('device_lookup', 'Device not found');
      logger.logSummary();
      const headers = getCorsHeaders(origin);
      return NextResponse.json(
        { error: 'Device not found' },
        { 
          status: 404,
          headers,
        }
      );
    }

    parsedLocation.patientId = device.patientId;
    logger.completeStep('device_lookup', 'success', undefined, { 
      deviceId: device.deviceId,
      patientId: device.patientId 
    });
    logger.updateDeviceInfo('device_lookup', deviceId, device.patientId);

    // 5단계: 실시간 이벤트 브로드캐스트
    logger.startStep('broadcast', '5. 이벤트 브로드캐스트');
    locationEventEmitter.emitLocation(device.patientId, parsedLocation);
    logger.completeStep('broadcast', 'success', {
      latitude: parsedLocation.latitude,
      longitude: parsedLocation.longitude,
      accuracy: parsedLocation.accuracy,
      speed: parsedLocation.speed,
      altitude: parsedLocation.altitude,
      timestamp: parsedLocation.timestamp,
    }, { patientId: device.patientId });

    // 6단계: 저장 모드 확인
    logger.startStep('save_mode_check', '6. 저장 모드 확인');
    const patient = await findPatientById(device.patientId);
    const saveMode = patient?.locationSaveMode || 'save';
    logger.completeStep('save_mode_check', 'success', undefined, { saveMode });

    if (saveMode === 'save') {
      // 7단계: DB 저장
      logger.startStep('db_save', '7. DB 저장');
      let result;
      try {
        result = await processor.processLocationData(body, serviceProvider, logger);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
        console.error('[Location Receive API] DB 저장 실패:', {
          error: errorMessage,
          deviceId,
          patientId: device.patientId,
        });
        logger.logError('db_save', error instanceof Error ? error : new Error(errorMessage));
        logger.logSummary();
        const headers = getCorsHeaders(origin);
        return NextResponse.json(
          {
            success: true,
            saveMode,
            broadcasted: true,
            saved: false,
            error: errorMessage,
          },
          { 
            status: 201,
            headers,
          }
        );
      }
      
      if (!result.success) {
        logger.logError('db_save', result.error || 'DB 저장 실패');
        logger.logSummary();
        const headers = getCorsHeaders(origin);
        return NextResponse.json(
          {
            success: true,
            saveMode,
            broadcasted: true,
            saved: false,
            error: result.error,
          },
          { 
            status: 201,
            headers,
          }
        );
      } else {
        logger.completeStep('db_save', 'success', {
          latitude: parsedLocation.latitude,
          longitude: parsedLocation.longitude,
          accuracy: parsedLocation.accuracy,
          speed: parsedLocation.speed,
          altitude: parsedLocation.altitude,
          timestamp: parsedLocation.timestamp,
        }, { locationLogId: result.locationLogId });
        
        // 8단계: 디바이스 업데이트
        logger.startStep('device_update', '8. 디바이스 업데이트');
        logger.completeStep('device_update', 'success', undefined, { 
          batteryLevel: parsedLocation.batteryLevel 
        });
        
        // 처리 이력 저장
        const historyItem = {
          id: `proc-${result.locationLogId}`,
          requestId: (logger as any).requestId,
          deviceId: deviceId,
          patientId: device.patientId,
          timestamp: new Date(),
          location: {
            latitude: parsedLocation.latitude,
            longitude: parsedLocation.longitude,
            accuracy: parsedLocation.accuracy,
            speed: parsedLocation.speed,
            altitude: parsedLocation.altitude,
            timestamp: parsedLocation.timestamp,
          },
          steps: (logger as any).steps.map((step: any) => ({
            step: step.step,
            status: step.result === 'success' ? 'completed' : step.result === 'error' ? 'error' : 'pending',
            duration: step.duration,
            error: step.error,
          })),
          result: {
            broadcasted: true,
            saved: true,
            locationLogId: result.locationLogId,
          },
          totalDuration: Date.now() - (logger as any).startTime,
        };
        processingHistoryStore.addHistory(deviceId, historyItem);
        
        // 마이크로 서비스 이벤트 발행 (비동기, 실패해도 응답은 정상 반환)
        publishLocationReceivedEvent({
          id: result.locationLogId || parsedLocation.id,
          patientId: device.patientId,
          deviceId: deviceId,
          latitude: parsedLocation.latitude,
          longitude: parsedLocation.longitude,
          accuracy: parsedLocation.accuracy,
          speed: parsedLocation.speed,
          altitude: parsedLocation.altitude,
          timestamp: parsedLocation.timestamp,
        }).catch((error) => {
          console.error("[Location Receive API] 마이크로 서비스 이벤트 발행 실패:", error);
        });
        
        logger.logSummary();
        const headers = getCorsHeaders(origin);
        return NextResponse.json(
          {
            success: true,
            saveMode,
            broadcasted: true,
            saved: true,
            locationLogId: result.locationLogId,
            serviceName: result.serviceName,
          },
          { 
            status: 201,
            headers,
          }
        );
      }
    } else {
      // 실시간 모드: DB 저장 생략
      logger.skipStep('db_save', '실시간 모드로 DB 저장 생략');
      logger.skipStep('device_update', '실시간 모드로 디바이스 업데이트 생략');
      
      // 처리 이력 저장 (실시간 모드)
      const historyItem = {
        id: `proc-${parsedLocation.id}`,
        requestId: (logger as any).requestId,
        deviceId: deviceId,
        patientId: device.patientId,
        timestamp: new Date(),
        location: {
          latitude: parsedLocation.latitude,
          longitude: parsedLocation.longitude,
          accuracy: parsedLocation.accuracy,
          speed: parsedLocation.speed,
          altitude: parsedLocation.altitude,
          timestamp: parsedLocation.timestamp,
        },
        steps: (logger as any).steps.map((step: any) => ({
          step: step.step,
          status: step.result === 'success' ? 'completed' : step.result === 'skipped' ? 'completed' : step.result === 'error' ? 'error' : 'pending',
          duration: step.duration,
          error: step.error,
        })),
        result: {
          broadcasted: true,
          saved: false,
        },
        totalDuration: Date.now() - (logger as any).startTime,
      };
      processingHistoryStore.addHistory(deviceId, historyItem);
      
      // 마이크로 서비스 이벤트 발행 (비동기, 실패해도 응답은 정상 반환)
      publishLocationReceivedEvent({
        id: parsedLocation.id,
        patientId: device.patientId,
        deviceId: deviceId,
        latitude: parsedLocation.latitude,
        longitude: parsedLocation.longitude,
        accuracy: parsedLocation.accuracy,
        speed: parsedLocation.speed,
        altitude: parsedLocation.altitude,
        timestamp: parsedLocation.timestamp,
      }).catch((error) => {
        console.error("[Location Receive API] 마이크로 서비스 이벤트 발행 실패:", error);
      });
      
      logger.logSummary();
      const headers = getCorsHeaders(origin);
      return NextResponse.json(
        {
          success: true,
          saveMode,
          broadcasted: true,
          saved: false,
        },
        { 
          status: 201,
          headers,
        }
      );
    }
  } catch (error) {
    logger.logError('unknown', error instanceof Error ? error : new Error('Unknown error'));
    logger.logSummary();
    const headers = getCorsHeaders(origin);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to process location data',
      },
      { 
        status: 500,
        headers,
      }
    );
  }
}

