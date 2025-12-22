# 실시간/저장 모드 구현 방안

## 개요

REALTIME_LOCATION_MODE_PROPOSAL.md를 기반으로 한 구체적인 구현 계획입니다.

---

## 구현 단계별 상세 계획

### Phase 1: 기본 인프라 구축

#### 1.1 이벤트 브로드캐스팅 시스템 구현

**파일:** `src/lib/location/events/location-event-emitter.ts` (신규)

```typescript
'use server';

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
```

**의존성:**
- Node.js 내장 `events` 모듈 (추가 설치 불필요)

---

#### 1.2 LocationProcessor 파싱/저장 분리

**파일:** `src/lib/location/services/location-processor.ts`

**변경 사항:**
1. `parseLocationDataOnly()` 메서드 추가 (파싱만 수행)
2. `processLocationData()` 메서드 유지 (기존 로직)

```typescript
export class LocationProcessor {
  // ... 기존 코드 ...

  /**
   * 위치 데이터 파싱만 수행 (DB 저장 안 함)
   * 실시간 모드에서 사용
   * @param rawData - 원시 위치 데이터
   * @param serviceProvider - 서비스 제공자
   * @returns 파싱된 위치 데이터 (LocationLog 형식)
   */
  parseLocationDataOnly(
    rawData: any,
    serviceProvider?: LocationServiceProvider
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
        id: `temp-${Date.now()}`, // 임시 ID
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

      return { location, deviceId };
    } catch (error) {
      console.error('[LocationProcessor] Error parsing location data:', error);
      return null;
    }
  }

  // 기존 processLocationData() 메서드 유지
  async processLocationData(...) {
    // ... 기존 로직 유지 ...
  }
}
```

---

#### 1.3 위치 데이터 수신 API 수정

**파일:** `src/app/api/location/receive/route.ts`

**변경 사항:**
1. 데이터 파싱 (저장 전)
2. 이벤트 브로드캐스트 (모든 모드)
3. 저장 모드 확인 후 조건부 DB 저장

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { getLocationProcessor } from '@/lib/location/services/location-processor';
import { locationEventEmitter } from '@/lib/location/events/location-event-emitter';
import { findDeviceByDeviceId, findPatientById } from '@/lib/location/db';
import type { LocationServiceProvider } from '@/lib/location/services/location-service.interface';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log('[Location Receive API] 수신된 요청 본문:', JSON.stringify(body, null, 2));
    
    const serviceProviderHeader = request.headers.get('X-Location-Service-Provider');
    const serviceProvider: LocationServiceProvider | undefined = 
      serviceProviderHeader && (serviceProviderHeader === 'smarttag' || serviceProviderHeader === 'traccar')
        ? serviceProviderHeader as LocationServiceProvider
        : undefined;

    const processor = getLocationProcessor();
    
    // 1. 데이터 파싱 (저장 전)
    const parsedResult = processor.parseLocationDataOnly(body, serviceProvider);
    
    if (!parsedResult) {
      return NextResponse.json(
        { error: 'Failed to parse location data' },
        { status: 400 }
      );
    }

    const { location: parsedLocation, deviceId } = parsedResult;

    // 2. 디바이스 조회하여 환자 ID 확인
    const device = await findDeviceByDeviceId(deviceId);
    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404 }
      );
    }

    // 환자 ID 설정
    parsedLocation.patientId = device.patientId;

    // 3. 즉시 실시간 이벤트 브로드캐스트 (모든 모드에서)
    locationEventEmitter.emitLocation(device.patientId, parsedLocation);
    console.log('[Location Receive API] 실시간 이벤트 브로드캐스트 완료');

    // 4. 저장 모드 확인
    const patient = await findPatientById(device.patientId);
    const saveMode = patient?.locationSaveMode || 'save'; // 기본값: 'save'

    if (saveMode === 'save') {
      // 저장 모드: DB 저장
      console.log('[Location Receive API] 저장 모드 - DB 저장 시작');
      const result = await processor.processLocationData(body, serviceProvider);
      
      if (!result.success) {
        console.error('[Location Receive API] DB 저장 실패:', result.error);
        // 실시간 이벤트는 이미 전송되었으므로 성공으로 처리
      } else {
        console.log('[Location Receive API] DB 저장 완료:', result.locationLogId);
      }
    } else {
      // 실시간 모드: DB 저장 안 함
      console.log('[Location Receive API] 실시간 모드 - DB 저장 생략');
    }

    return NextResponse.json(
      {
        success: true,
        saveMode,
        broadcasted: true,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Location Receive API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Failed to process location data',
      },
      { status: 500 }
    );
  }
}
```

---

### Phase 2: 실시간 통신 구현

#### 2.1 SSE 스트림 API 구현

**파일:** `src/app/api/location/stream/[patientId]/route.ts` (신규)

```typescript
import { NextRequest } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { locationEventEmitter } from '@/lib/location/events/location-event-emitter';
import type { LocationLog } from '@/lib/location/types';

/**
 * Server-Sent Events (SSE) 스트림 API
 * 실시간 위치 데이터를 클라이언트에 전송
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    // 인증 확인
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response('Unauthorized', { status: 401 });
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const { patientId } = await params;
    console.log(`[Location Stream API] SSE 연결 시작: patientId=${patientId}`);

    // ReadableStream 생성
    const stream = new ReadableStream({
      start(controller) {
        // 이벤트 리스너 등록
        const eventHandler = (location: LocationLog) => {
          try {
            const data = `data: ${JSON.stringify(location)}\n\n`;
            controller.enqueue(new TextEncoder().encode(data));
            console.log(`[Location Stream API] 데이터 전송: patientId=${patientId}`);
          } catch (error) {
            console.error('[Location Stream API] 데이터 전송 오류:', error);
          }
        };

        locationEventEmitter.on(`patient:${patientId}`, eventHandler);

        // 연결 종료 시 리스너 제거
        request.signal.addEventListener('abort', () => {
          locationEventEmitter.removeListener(`patient:${patientId}`, eventHandler);
          console.log(`[Location Stream API] SSE 연결 종료: patientId=${patientId}`);
          controller.close();
        });

        // 초기 연결 확인 메시지
        const initMessage = `data: ${JSON.stringify({ type: 'connected', patientId })}\n\n`;
        controller.enqueue(new TextEncoder().encode(initMessage));
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no', // Nginx 버퍼링 비활성화
      },
    });
  } catch (error) {
    console.error('[Location Stream API] 오류:', error);
    return new Response(
      JSON.stringify({ error: 'Failed to establish stream' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
```

**주의사항:**
- Next.js App Router에서 SSE는 Edge Runtime에서 제한이 있을 수 있음
- 필요시 `export const runtime = 'nodejs'` 설정

---

#### 2.2 클라이언트 SSE 구독 훅 구현

**파일:** `src/hooks/use-location-stream.ts` (신규)

```typescript
'use client';

import { useEffect, useState, useRef } from 'react';
import { useAuthStore } from '@/store/auth-store';
import type { LocationLog } from '@/lib/location/types';

interface UseLocationStreamOptions {
  enabled?: boolean;
  maxLocations?: number;
}

/**
 * 실시간 위치 데이터 스트림 훅
 * SSE를 통해 실시간 위치 데이터를 수신
 */
export function useLocationStream(
  patientId: string | null,
  options: UseLocationStreamOptions = {}
) {
  const { enabled = true, maxLocations = 100 } = options;
  const { token } = useAuthStore();
  const [locations, setLocations] = useState<LocationLog[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!enabled || !patientId || !token) {
      return;
    }

    // 기존 연결 종료
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // SSE 연결 생성
    const eventSource = new EventSource(
      `/api/location/stream/${patientId}`,
      {
        withCredentials: true,
      }
    );

    // Authorization 헤더는 EventSource에서 직접 지원하지 않으므로
    // 쿼리 파라미터로 전달하거나 별도 인증 방식 필요
    // 임시로 쿠키 기반 인증 사용 권장

    eventSource.onopen = () => {
      console.log('[useLocationStream] SSE 연결 성공');
      setIsConnected(true);
      setError(null);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // 연결 확인 메시지
        if (data.type === 'connected') {
          console.log('[useLocationStream] 연결 확인:', data);
          return;
        }

        // 위치 데이터 추가
        const location = data as LocationLog;
        setLocations(prev => {
          const updated = [location, ...prev];
          // 최대 개수 제한
          return updated.slice(0, maxLocations);
        });
      } catch (err) {
        console.error('[useLocationStream] 데이터 파싱 오류:', err);
        setError(err instanceof Error ? err : new Error('Failed to parse location data'));
      }
    };

    eventSource.onerror = (err) => {
      console.error('[useLocationStream] SSE 오류:', err);
      setIsConnected(false);
      setError(new Error('SSE connection error'));
      
      // 자동 재연결 시도 (EventSource가 자동으로 재연결 시도)
    };

    eventSourceRef.current = eventSource;

    // 정리 함수
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      setIsConnected(false);
    };
  }, [enabled, patientId, token, maxLocations]);

  return {
    locations,
    isConnected,
    error,
    latestLocation: locations[0] || null,
  };
}
```

**주의사항:**
- EventSource는 Authorization 헤더를 직접 지원하지 않음
- 대안: 쿠키 기반 인증 또는 쿼리 파라미터로 토큰 전달

**개선안: 쿠키 기반 인증 또는 쿼리 파라미터 사용**

```typescript
// 쿼리 파라미터로 토큰 전달 (보안 주의)
const eventSource = new EventSource(
  `/api/location/stream/${patientId}?token=${encodeURIComponent(token)}`
);
```

---

### Phase 3: 저장 모드 관리

#### 3.1 데이터베이스 스키마 추가

**파일:** `supabase/migrations/010_add_location_save_mode_to_patients.sql` (신규)

```sql
-- 환자별 위치 데이터 저장 모드 추가
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS location_save_mode VARCHAR(10) DEFAULT 'save';

-- 인덱스 추가 (선택적)
CREATE INDEX IF NOT EXISTS idx_patients_location_save_mode 
ON patients(location_save_mode);

-- 기존 데이터는 'save' 모드로 설정
UPDATE patients 
SET location_save_mode = 'save' 
WHERE location_save_mode IS NULL;

-- 제약 조건 추가
ALTER TABLE patients 
ADD CONSTRAINT check_location_save_mode 
CHECK (location_save_mode IN ('save', 'realtime'));
```

---

#### 3.2 저장 모드 조회/설정 API

**파일:** `src/app/api/patients/[patientId]/location-mode/route.ts` (신규)

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { findPatientById, updatePatient } from '@/lib/location/db';

/**
 * GET: 환자의 위치 저장 모드 조회
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const { patientId } = await params;
    const patient = await findPatientById(patientId);

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    return NextResponse.json({
      patientId,
      locationSaveMode: patient.locationSaveMode || 'save',
    });
  } catch (error) {
    console.error('[Location Mode API] 오류:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to get location mode' },
      { status: 500 }
    );
  }
}

/**
 * PATCH: 환자의 위치 저장 모드 설정
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    await verifyAccessToken(token);

    const { patientId } = await params;
    const body = await request.json();
    const { locationSaveMode } = body;

    if (!locationSaveMode || !['save', 'realtime'].includes(locationSaveMode)) {
      return NextResponse.json(
        { error: 'Invalid locationSaveMode. Must be "save" or "realtime"' },
        { status: 400 }
      );
    }

    const patient = await updatePatient(patientId, {
      locationSaveMode,
    });

    if (!patient) {
      return NextResponse.json({ error: 'Patient not found' }, { status: 404 });
    }

    return NextResponse.json({
      patientId,
      locationSaveMode: patient.locationSaveMode,
    });
  } catch (error) {
    console.error('[Location Mode API] 오류:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update location mode' },
      { status: 500 }
    );
  }
}
```

---

#### 3.3 Patient 타입 확장

**파일:** `src/lib/location/types.ts`

```typescript
export interface Patient {
  // ... 기존 필드 ...
  locationSaveMode?: 'save' | 'realtime';
}
```

---

### Phase 4: UI 통합

#### 4.1 enhanced-patient-detail.tsx 수정

**파일:** `src/components/caregiver/enhanced-patient-detail.tsx`

**주요 변경사항:**
1. 모드 선택 UI 추가
2. 실시간 모드: `useLocationStream` 훅 사용
3. 저장 모드: 기존 `useLocationHistory` / `useLatestLocation` 훅 사용

```typescript
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Radio, Database, Wifi } from 'lucide-react';
import { MapView } from '@/components/dashboard/map-view';
import { useLocationHistory, useLatestLocation } from '@/hooks/use-location';
import { useLocationStream } from '@/hooks/use-location-stream';
import { useAuthStore } from '@/store/auth-store';
// ... 기존 imports ...

export function EnhancedPatientDetail({ patient, ... }) {
  const [locationMode, setLocationMode] = useState<'realtime' | 'save'>('save');
  const { token } = useAuthStore();

  // 실시간 모드: SSE 스트림
  const {
    locations: realtimeLocations,
    isConnected: isRealtimeConnected,
    latestLocation: realtimeLatestLocation,
  } = useLocationStream(
    locationMode === 'realtime' ? patient?.id || null : null,
    { enabled: locationMode === 'realtime' }
  );

  // 저장 모드: 기존 훅
  const { data: latestLocation } = useLatestLocation(
    locationMode === 'save' ? patient?.id || null : null
  );
  const { data: locationHistory } = useLocationHistory(
    locationMode === 'save' ? patient?.id || null : null,
    50
  );

  // 저장 모드 설정 API 호출 (환자 정보 로드 시)
  useEffect(() => {
    if (patient?.id && token) {
      fetch(`/api/patients/${patient.id}/location-mode`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => res.json())
        .then(data => {
          if (data.locationSaveMode) {
            setLocationMode(data.locationSaveMode);
          }
        })
        .catch(err => console.error('저장 모드 조회 실패:', err));
    }
  }, [patient?.id, token]);

  // 저장 모드 변경 핸들러
  const handleModeChange = async (mode: 'realtime' | 'save') => {
    if (!patient?.id || !token) return;

    try {
      const response = await fetch(`/api/patients/${patient.id}/location-mode`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ locationSaveMode: mode }),
      });

      if (response.ok) {
        setLocationMode(mode);
      } else {
        console.error('저장 모드 변경 실패');
      }
    } catch (error) {
      console.error('저장 모드 변경 오류:', error);
    }
  };

  // 표시할 데이터 선택
  const displayLocations = locationMode === 'realtime' 
    ? realtimeLocations 
    : locationHistory || [];
  
  const displayLatestLocation = locationMode === 'realtime'
    ? realtimeLatestLocation
    : latestLocation;

  return (
    <div className="space-y-6">
      {/* ... 기존 코드 ... */}

      <Tabs defaultValue="movement" className="space-y-4">
        <TabsList>
          {/* ... 기존 탭 ... */}
        </TabsList>

        <TabsContent value="movement" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>이동 경로 지도</CardTitle>
                  <CardDescription>
                    {locationMode === 'realtime' 
                      ? '실시간 위치 데이터를 표시합니다 (DB 저장 안 함)'
                      : '저장된 위치 데이터를 표시합니다'}
                  </CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={locationMode === 'realtime' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleModeChange('realtime')}
                  >
                    <Radio className="h-4 w-4 mr-2" />
                    실시간
                  </Button>
                  <Button
                    variant={locationMode === 'save' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => handleModeChange('save')}
                  >
                    <Database className="h-4 w-4 mr-2" />
                    저장
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* 실시간 모드 상태 표시 */}
              {locationMode === 'realtime' && (
                <Badge 
                  variant={isRealtimeConnected ? 'default' : 'destructive'} 
                  className="mb-2"
                >
                  <Wifi className="h-3 w-3 mr-1" />
                  {isRealtimeConnected 
                    ? `실시간 모드 - ${realtimeLocations.length}개 위치 수신 중`
                    : '연결 중...'}
                </Badge>
              )}

              {displayLatestLocation && displayLocations.length > 0 ? (
                <div className="h-[400px] rounded-lg overflow-hidden">
                  <MapView
                    location={displayLatestLocation}
                    locations={displayLocations}
                    height="100%"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center h-[400px] text-muted-foreground">
                  <div className="text-center">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>이동 경로 데이터가 없습니다</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* ... 기존 테이블 ... */}
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## 구현 체크리스트

### Phase 1: 기본 인프라
- [ ] `src/lib/location/events/location-event-emitter.ts` 생성
- [ ] `LocationProcessor.parseLocationDataOnly()` 메서드 추가
- [ ] `src/app/api/location/receive/route.ts` 수정 (이벤트 브로드캐스트 추가)

### Phase 2: 실시간 통신
- [ ] `src/app/api/location/stream/[patientId]/route.ts` 생성
- [ ] `src/hooks/use-location-stream.ts` 생성
- [ ] SSE 인증 방식 결정 및 구현

### Phase 3: 저장 모드 관리
- [ ] `supabase/migrations/010_add_location_save_mode_to_patients.sql` 생성
- [ ] `src/app/api/patients/[patientId]/location-mode/route.ts` 생성
- [ ] `Patient` 타입에 `locationSaveMode` 필드 추가
- [ ] `findPatientById`, `updatePatient` 함수 수정

### Phase 4: UI 통합
- [ ] `enhanced-patient-detail.tsx` 수정
- [ ] 모드 선택 UI 추가
- [ ] 실시간 모드 데이터 표시
- [ ] 저장 모드 데이터 표시

### Phase 5: 테스트 및 최적화
- [ ] 실시간 모드 테스트
- [ ] 저장 모드 테스트
- [ ] 메모리 관리 확인
- [ ] 연결 관리 확인
- [ ] 성능 최적화

---

## 주의사항 및 고려사항

### 1. SSE 인증 문제
**문제:** EventSource는 Authorization 헤더를 직접 지원하지 않음

**해결 방안:**
1. 쿠키 기반 인증 사용 (권장)
2. 쿼리 파라미터로 토큰 전달 (보안 주의)
3. 별도 인증 엔드포인트로 세션 생성

### 2. Next.js Edge Runtime 제한
**문제:** Edge Runtime에서 EventEmitter 사용 제한

**해결 방안:**
- `export const runtime = 'nodejs'` 설정
- 또는 별도 Node.js 서버 사용

### 3. 메모리 관리
- 실시간 모드에서 클라이언트 메모리에 최대 100개만 유지
- 오래된 데이터 자동 삭제

### 4. 연결 관리
- SSE 연결 끊김 시 자동 재연결
- 여러 클라이언트 동시 연결 지원
- 연결 해제 시 리소스 정리

### 5. 에러 처리
- SSE 연결 실패 시 폴백 (저장 모드로 전환)
- 데이터 파싱 오류 처리
- 네트워크 오류 처리

---

## 예상 개발 시간

- Phase 1: 2-3시간
- Phase 2: 3-4시간
- Phase 3: 2-3시간
- Phase 4: 3-4시간
- Phase 5: 2-3시간

**총 예상 시간:** 12-17시간

---

## 다음 단계

1. Phase 1부터 순차적으로 구현
2. 각 Phase 완료 후 테스트
3. 문제 발생 시 문서 참조하여 수정
4. 최종 통합 테스트

