/**
 * SmartThings 웹훅 수신 엔드포인트
 * POST /api/webhooks/smartthings
 * 
 * SmartThings에서 위치 업데이트 시 호출
 */

import { NextRequest, NextResponse } from 'next/server';
import { getLocationProcessor } from '@/lib/location/services/location-processor';
import type { SmartThingsWebhookPayload } from '@/lib/smartthings/types';

/**
 * 웹훅 검증 (실제 구현 시 SmartThings 서명 검증 필요)
 */
function verifyWebhook(request: NextRequest, body: any): boolean {
  // TODO: SmartThings 웹훅 서명 검증 구현
  // const signature = request.headers.get('x-smartthings-signature');
  // const secret = process.env.SMARTTHINGS_WEBHOOK_SECRET;
  // return verifySignature(body, signature, secret);
  
  // 개발 환경에서는 검증 생략
  if (process.env.NODE_ENV === 'development') {
    return true;
  }
  
  // 프로덕션에서는 반드시 검증 필요
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as SmartThingsWebhookPayload;
    
    // 웹훅 검증
    if (!verifyWebhook(request, body)) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }
    
    const { lifecycle, eventData } = body;
    
    // CREATE 또는 UPDATE 이벤트만 처리
    if (lifecycle !== 'CREATE' && lifecycle !== 'UPDATE') {
      return NextResponse.json({
        success: true,
        message: 'Event ignored',
      });
    }
    
    if (!eventData.location) {
      return NextResponse.json({
        success: true,
        message: 'No location data in event',
      });
    }
    
    // 디버깅: 웹훅 수신 데이터 로그
    console.log('[SmartThings Webhook] Webhook received:', {
      lifecycle,
      deviceId: eventData.deviceId,
      hasLocation: !!eventData.location,
    });
    
    if (process.env.NODE_ENV === 'development' && eventData.location) {
      console.log('[SmartThings Webhook] Received location data:', JSON.stringify(eventData.location, null, 2));
    }

    // 위치 데이터 형식 디버깅
    console.log('[SmartThings Webhook] 위치 데이터 형식 분석:', {
      hasLatitude: eventData.location?.latitude !== undefined,
      hasLongitude: eventData.location?.longitude !== undefined,
      hasLat: eventData.location?.lat !== undefined,
      hasLng: eventData.location?.lng !== undefined,
      hasCoordinates: Array.isArray(eventData.location?.coordinates),
      coordinatesLength: Array.isArray(eventData.location?.coordinates) 
        ? eventData.location.coordinates.length 
        : 0,
    });
    
    // SmartThings 웹훅 응답 형식 확인 및 처리
    // 여러 형식 지원: { latitude, longitude }, { lat, lng }, [lng, lat] 배열
    let latitude: number;
    let longitude: number;
    
    if (eventData.location.latitude !== undefined && eventData.location.longitude !== undefined) {
      // 형식 1: { latitude, longitude }
      latitude = eventData.location.latitude;
      longitude = eventData.location.longitude;
    } else if (eventData.location.lat !== undefined && eventData.location.lng !== undefined) {
      // 형식 2: { lat, lng }
      latitude = eventData.location.lat;
      longitude = eventData.location.lng;
    } else if (Array.isArray(eventData.location.coordinates) && eventData.location.coordinates.length >= 2) {
      // 형식 3: GeoJSON 형식 [longitude, latitude] 배열
      // GeoJSON은 [longitude, latitude] 순서이므로 반대로 변환
      longitude = eventData.location.coordinates[0];
      latitude = eventData.location.coordinates[1];
    } else {
      console.error('[SmartThings Webhook] Unknown location format:', eventData.location);
      return NextResponse.json({
        success: false,
        message: 'Invalid location format',
      }, { status: 400 });
    }
    
    // SmartThings 웹훅 데이터를 SmartTag 형식으로 변환
    // LocationProcessor가 처리할 수 있는 형식으로 변환
    const locationData = {
      deviceId: eventData.deviceId,
      location: {
        latitude,
        longitude,
        altitude: eventData.location.altitude,
        accuracy: eventData.location.accuracy,
        timestamp: eventData.location.timestamp ? new Date(eventData.location.timestamp) : new Date(),
        speed: eventData.location.speed,
        heading: eventData.location.heading,
      },
      batteryLevel: eventData.batteryLevel,
      signalStrength: eventData.signalStrength,
      isSimulation: false, // SmartThings 웹훅은 실제 데이터
    };
    
    // 디버깅: 변환된 데이터 로그
    console.log('[SmartThings Webhook] Converted location:', {
      deviceId: eventData.deviceId,
      latitude: locationData.location.latitude,
      longitude: locationData.location.longitude,
      accuracy: locationData.location.accuracy,
      timestamp: locationData.location.timestamp.toISOString(),
    });

    // 좌표 유효성 검증
    if (Math.abs(locationData.location.latitude) > 90) {
      console.error('[SmartThings Webhook] ⚠️ 위도 값이 유효 범위를 벗어남:', locationData.location.latitude);
    }
    if (Math.abs(locationData.location.longitude) > 180) {
      console.error('[SmartThings Webhook] ⚠️ 경도 값이 유효 범위를 벗어남:', locationData.location.longitude);
    }
    if (locationData.location.accuracy && locationData.location.accuracy > 100) {
      console.warn('[SmartThings Webhook] ⚠️ GPS 정확도가 낮습니다:', locationData.location.accuracy, 'm');
    }
    
    // LocationProcessor를 사용하여 위치 데이터 처리
    const processor = getLocationProcessor();
    const result = await processor.processLocationData(locationData, 'smarttag');
    
    if (!result.success) {
      console.error('[SmartThings Webhook] ❌ Failed to process location:', result.error);
      throw new Error(result.error || 'Failed to process location data');
    }
    
    console.log(
      `[SmartThings Webhook] ✅ Successfully saved location for device ${eventData.deviceId}: ` +
      `${locationData.location.latitude}, ${locationData.location.longitude}`
    );
    
    return NextResponse.json({
      success: true,
      message: 'Location data saved',
    });
  } catch (error) {
    console.error('[SmartThings Webhook] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Webhook processing failed',
      },
      { status: 500 }
    );
  }
}

