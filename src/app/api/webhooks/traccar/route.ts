/**
 * Traccar 웹훅 수신 엔드포인트
 * POST /api/webhooks/traccar
 * 
 * Traccar 서버에서 위치 업데이트 시 호출됩니다.
 * Traccar 설정에서 이 URL을 웹훅으로 등록해야 합니다.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getLocationProcessor } from '@/lib/location/services/location-processor';
import { getTraccarConfig } from '@/lib/location/services/location-service-config';

/**
 * Traccar 웹훅 검증
 * Traccar는 기본적으로 HTTP Basic Auth 또는 API Key를 사용합니다.
 */
function verifyWebhook(request: NextRequest, body: any): boolean {
  const config = getTraccarConfig();
  
  // 웹훅 시크릿이 설정되어 있으면 검증
  if (config.webhookSecret) {
    const signature = request.headers.get('X-Traccar-Signature');
    if (!signature || signature !== config.webhookSecret) {
      return false;
    }
  }
  
  // 개발 환경에서는 검증 생략
  if (process.env.NODE_ENV === 'development') {
    return true;
  }
  
  // 프로덕션에서는 API Key 또는 Basic Auth 검증 필요
  // TODO: 실제 Traccar 인증 방식에 맞게 구현
  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('[Traccar Webhook] 수신된 요청 본문:', JSON.stringify(body, null, 2));
    
    // 웹훅 검증
    if (!verifyWebhook(request, body)) {
      return NextResponse.json(
        { error: 'Invalid webhook signature' },
        { status: 401 }
      );
    }
    
    // Traccar 웹훅 형식 확인
    // Traccar는 여러 형식으로 데이터를 전송할 수 있습니다:
    // 1. 단일 위치 데이터: { deviceId, latitude, longitude, ... }
    // 2. 이벤트 형식: { event: { type: 'positionUpdate', position: { ... } } }
    // 3. 배열 형식: [{ deviceId, latitude, longitude, ... }]
    
    let positionData: any;
    
    if (Array.isArray(body)) {
      // 배열 형식: 여러 위치 데이터
      if (body.length === 0) {
        return NextResponse.json({
          success: true,
          message: 'No position data in array',
        });
      }
      // 첫 번째 위치 데이터만 처리 (또는 모든 데이터를 순회 처리 가능)
      positionData = body[0];
    } else if (body.event && body.event.type === 'positionUpdate' && body.event.position) {
      // 이벤트 형식
      positionData = {
        ...body.event.position,
        deviceId: body.event.deviceId || body.deviceId,
      };
    } else if (body.deviceId && body.latitude && body.longitude) {
      // 직접 위치 데이터 형식
      positionData = body;
    } else {
      console.error('[Traccar Webhook] Unknown data format:', body);
      return NextResponse.json({
        success: false,
        message: 'Invalid Traccar webhook format',
      }, { status: 400 });
    }
    
    console.log('[Traccar Webhook] 처리할 위치 데이터:', {
      deviceId: positionData.deviceId || positionData.device?.id,
      latitude: positionData.latitude,
      longitude: positionData.longitude,
      fixTime: positionData.fixTime,
    });
    
    // LocationProcessor를 사용하여 위치 데이터 처리
    const processor = getLocationProcessor();
    const result = await processor.processLocationData(positionData, 'traccar');
    
    if (!result.success) {
      console.error('[Traccar Webhook] ❌ Failed to process location:', result.error);
      return NextResponse.json(
        {
          success: false,
          error: result.error || 'Failed to process location data',
        },
        { status: 400 }
      );
    }
    
    console.log(
      `[Traccar Webhook] ✅ Successfully saved location for device ${positionData.deviceId || positionData.device?.id}: ` +
      `${positionData.latitude}, ${positionData.longitude}`
    );
    
    return NextResponse.json({
      success: true,
      message: 'Location data saved',
      locationLogId: result.locationLogId,
    });
  } catch (error) {
    console.error('[Traccar Webhook] Error:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Webhook processing failed',
      },
      { status: 500 }
    );
  }
}

