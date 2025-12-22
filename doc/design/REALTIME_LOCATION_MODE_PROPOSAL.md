# 보호자 관리 이동 경로 지도 실시간/저장 모드 제안

## 요구사항 요약

1. **실시간 모드**: 실시간으로 들어오는 데이터를 지도에 표시 (DB 저장 안 함)
2. **저장 모드**: DB에 저장된 데이터를 지도에 표시 (기존 방식)
3. **데이터 수집 정책**: 수집되는 데이터는 우선 지도에 표시하고, 저장 모드일 때만 DB에 저장

---

## 현재 구조 분석

### 현재 데이터 흐름

```
위치 데이터 수신
    ↓
/api/location/receive (POST)
    ↓
LocationProcessor.processLocationData()
    ↓
saveLocationData() → DB 저장 (항상)
    ↓
useLocationHistory() / useLatestLocation()
    ↓ (5초/30초 간격 폴링)
/api/location/patient/[patientId] (GET)
    ↓
findLocationLogsByPatientId() → DB 조회
    ↓
enhanced-patient-detail.tsx → 지도 표시
```

### 문제점

1. **항상 DB 저장**: 모든 위치 데이터가 DB에 저장되어 저장 공간 낭비
2. **폴링 기반**: 5초/30초 간격 폴링으로 실시간성이 떨어짐
3. **모드 선택 없음**: 실시간 모니터링과 저장 모드를 선택할 수 없음

---

## 제안 아키텍처

### 1. 전체 데이터 흐름

```
위치 데이터 수신
    ↓
/api/location/receive (POST)
    ↓
LocationProcessor.processLocationData()
    ↓
┌─────────────────────────────────────┐
│  실시간 이벤트 브로드캐스트          │
│  (WebSocket/SSE)                    │
│  → 모든 클라이언트에 즉시 전송      │
└─────────────────────────────────────┘
    ↓
┌─────────────────────────────────────┐
│  저장 모드 확인                     │
│  - 저장 모드: DB 저장               │
│  - 실시간 모드: DB 저장 안 함       │
└─────────────────────────────────────┘
```

### 2. 클라이언트 데이터 소스

```
┌─────────────────────────────────────┐
│  모드 선택                          │
│  - 실시간 모드: WebSocket/SSE 구독  │
│  - 저장 모드: 기존 API 폴링         │
└─────────────────────────────────────┘
    ↓
┌─────────────────────────────────────┐
│  지도 표시                          │
│  - 실시간 모드: 스트림 데이터       │
│  - 저장 모드: DB 조회 데이터        │
└─────────────────────────────────────┘
```

---

## 구현 제안

### 1. 실시간 통신 방식 선택

#### 옵션 A: Server-Sent Events (SSE) ⭐ **권장**

**장점:**
- HTTP 기반으로 구현 간단
- Next.js API Routes와 호환성 좋음
- 자동 재연결 지원
- 단방향 통신 (서버 → 클라이언트)으로 위치 데이터 전송에 적합

**단점:**
- 단방향 통신만 가능 (클라이언트 → 서버는 별도 API 필요)

**구현 예시:**
```typescript
// app/api/location/stream/[patientId]/route.ts
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ patientId: string }> }
) {
  const { patientId } = await params;
  
  const stream = new ReadableStream({
    start(controller) {
      // 위치 데이터 수신 시 이벤트 발생
      locationEventEmitter.on(`patient:${patientId}`, (location) => {
        const data = `data: ${JSON.stringify(location)}\n\n`;
        controller.enqueue(new TextEncoder().encode(data));
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
```

#### 옵션 B: WebSocket

**장점:**
- 양방향 통신 가능
- 낮은 지연시간
- 실시간성 우수

**단점:**
- Next.js에서 구현 복잡 (별도 서버 필요)
- 연결 관리 복잡
- 인프라 추가 필요

**구현 예시:**
```typescript
// socket.io 또는 ws 사용
import { Server } from 'socket.io';

io.on('connection', (socket) => {
  socket.on('subscribe:patient', (patientId: string) => {
    socket.join(`patient:${patientId}`);
  });
});

// 위치 데이터 수신 시
io.to(`patient:${patientId}`).emit('location', locationData);
```

**권장:** SSE (Server-Sent Events) - 구현 간단하고 Next.js와 호환성 좋음

---

### 2. 위치 데이터 수신 API 수정

**파일:** `src/app/api/location/receive/route.ts`

**변경 사항:**
1. 위치 데이터 수신 시 즉시 이벤트 브로드캐스트
2. 저장 모드 확인 후 조건부 DB 저장

```typescript
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // LocationProcessor로 데이터 처리 (DB 저장 전)
    const processor = getLocationProcessor();
    const parsedData = processor.parseLocationData(body);
    
    // 1. 즉시 실시간 이벤트 브로드캐스트 (모든 모드에서)
    locationEventEmitter.emit(`patient:${patientId}`, parsedData);
    
    // 2. 저장 모드 확인
    const saveMode = await getPatientSaveMode(patientId);
    
    if (saveMode === 'save') {
      // 저장 모드: DB 저장
      await processor.processLocationData(body, serviceProvider);
    } else {
      // 실시간 모드: DB 저장 안 함
      console.log('[Location Receive] 실시간 모드 - DB 저장 생략');
    }
    
    return NextResponse.json({ success: true });
  } catch (error) {
    // ...
  }
}
```

---

### 3. 저장 모드 관리

#### 옵션 A: 사용자 설정 (환자별)

**데이터베이스 스키마:**
```sql
ALTER TABLE patients ADD COLUMN location_save_mode VARCHAR(10) DEFAULT 'save';
-- 'save' | 'realtime'
```

**장점:**
- 환자별로 독립적인 설정
- 유연한 관리

**단점:**
- 데이터베이스 스키마 변경 필요

#### 옵션 B: 세션/컴포넌트 상태

**구현:**
```typescript
// enhanced-patient-detail.tsx
const [saveMode, setSaveMode] = useState<'save' | 'realtime'>('save');

// API 호출 시 헤더로 전달
const response = await fetch('/api/location/receive', {
  method: 'POST',
  headers: {
    'X-Location-Save-Mode': saveMode,
  },
  body: JSON.stringify(locationData),
});
```

**장점:**
- 스키마 변경 불필요
- 즉시 적용 가능

**단점:**
- 서버 재시작 시 설정 손실
- 여러 클라이언트 간 동기화 어려움

**권장:** 옵션 A (데이터베이스 스키마) - 영구 저장 및 일관성 보장

---

### 4. 클라이언트 컴포넌트 수정

**파일:** `src/components/caregiver/enhanced-patient-detail.tsx`

**변경 사항:**
1. 모드 선택 UI 추가
2. 실시간 모드: SSE 구독
3. 저장 모드: 기존 폴링 방식

```typescript
export function EnhancedPatientDetail({ patient, ... }) {
  const [locationMode, setLocationMode] = useState<'realtime' | 'save'>('save');
  const [realtimeLocations, setRealtimeLocations] = useState<LocationLog[]>([]);
  
  // 실시간 모드: SSE 구독
  useEffect(() => {
    if (locationMode === 'realtime' && patient?.id) {
      const eventSource = new EventSource(`/api/location/stream/${patient.id}`);
      
      eventSource.onmessage = (event) => {
        const location = JSON.parse(event.data);
        setRealtimeLocations(prev => [location, ...prev].slice(0, 100)); // 최대 100개 유지
      };
      
      return () => eventSource.close();
    }
  }, [locationMode, patient?.id]);
  
  // 저장 모드: 기존 훅 사용
  const { data: latestLocation } = useLatestLocation(
    locationMode === 'save' ? patient?.id || null : null
  );
  const { data: locationHistory } = useLocationHistory(
    locationMode === 'save' ? patient?.id || null : null,
    50
  );
  
  // 표시할 데이터 선택
  const displayLocations = locationMode === 'realtime' 
    ? realtimeLocations 
    : locationHistory || [];
  
  const displayLatestLocation = locationMode === 'realtime'
    ? realtimeLocations[0] || null
    : latestLocation;
  
  return (
    <div>
      {/* 모드 선택 UI */}
      <div className="flex gap-2 mb-4">
        <Button
          variant={locationMode === 'realtime' ? 'default' : 'outline'}
          onClick={() => setLocationMode('realtime')}
        >
          실시간 모드
        </Button>
        <Button
          variant={locationMode === 'save' ? 'default' : 'outline'}
          onClick={() => setLocationMode('save')}
        >
          저장 모드
        </Button>
      </div>
      
      {/* 지도 표시 */}
      <MapView
        location={displayLatestLocation}
        locations={displayLocations}
        height="100%"
      />
    </div>
  );
}
```

---

### 5. 이벤트 브로드캐스팅 시스템

**파일:** `src/lib/location/events/location-event-emitter.ts` (신규)

```typescript
import { EventEmitter } from 'events';

class LocationEventEmitter extends EventEmitter {
  private static instance: LocationEventEmitter;

  static getInstance(): LocationEventEmitter {
    if (!LocationEventEmitter.instance) {
      LocationEventEmitter.instance = new LocationEventEmitter();
    }
    return LocationEventEmitter.instance;
  }

  emitLocation(patientId: string, location: LocationLog): void {
    this.emit(`patient:${patientId}`, location);
  }
}

export const locationEventEmitter = LocationEventEmitter.getInstance();
```

**사용:**
```typescript
// 위치 데이터 수신 시
import { locationEventEmitter } from '@/lib/location/events/location-event-emitter';

locationEventEmitter.emitLocation(patientId, locationData);
```

---

### 6. LocationProcessor 수정

**파일:** `src/lib/location/services/location-processor.ts`

**변경 사항:**
1. 데이터 파싱과 저장 분리
2. 파싱된 데이터 반환 (저장 전)

```typescript
export class LocationProcessor {
  // 데이터 파싱만 수행 (저장 안 함)
  parseLocationDataOnly(
    rawData: any,
    serviceProvider?: LocationServiceProvider
  ): LocationLog | null {
    // ... 파싱 로직만 수행
    return parsedLocation;
  }
  
  // 기존 메서드 유지 (저장 포함)
  async processLocationData(...) {
    // ... 기존 로직
  }
}
```

---

## 데이터 흐름 상세

### 실시간 모드

```
1. 위치 데이터 수신
   POST /api/location/receive
   
2. 데이터 파싱
   LocationProcessor.parseLocationDataOnly()
   
3. 이벤트 브로드캐스트
   locationEventEmitter.emitLocation(patientId, location)
   
4. SSE 스트림 전송
   GET /api/location/stream/[patientId]
   → 클라이언트에 즉시 전송
   
5. 클라이언트 수신 및 지도 표시
   EventSource.onmessage → setRealtimeLocations()
   
6. DB 저장 안 함 ❌
```

### 저장 모드

```
1. 위치 데이터 수신
   POST /api/location/receive
   
2. 데이터 파싱 및 저장
   LocationProcessor.processLocationData()
   → DB 저장 ✅
   
3. 이벤트 브로드캐스트 (선택적)
   locationEventEmitter.emitLocation(patientId, location)
   
4. 클라이언트 폴링
   useLocationHistory() / useLatestLocation()
   → 5초/30초 간격 조회
   
5. 지도 표시
   DB에서 조회한 데이터 표시
```

---

## UI/UX 제안

### 모드 선택 UI

```typescript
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
          onClick={() => setLocationMode('realtime')}
        >
          <Radio className="h-4 w-4 mr-2" />
          실시간
        </Button>
        <Button
          variant={locationMode === 'save' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setLocationMode('save')}
        >
          <Database className="h-4 w-4 mr-2" />
          저장
        </Button>
      </div>
    </div>
  </CardHeader>
  <CardContent>
    {/* 지도 표시 */}
  </CardContent>
</Card>
```

### 상태 표시

```typescript
{locationMode === 'realtime' && (
  <Badge variant="outline" className="mb-2">
    <Wifi className="h-3 w-3 mr-1" />
    실시간 모드 - {realtimeLocations.length}개 위치 수신 중
  </Badge>
)}
```

---

## 구현 단계

### Phase 1: 기본 인프라
1. ✅ 이벤트 브로드캐스팅 시스템 구현
2. ✅ LocationProcessor 파싱/저장 분리
3. ✅ 위치 데이터 수신 API 수정 (이벤트 브로드캐스트 추가)

### Phase 2: 실시간 통신
4. ✅ SSE 스트림 API 구현 (`/api/location/stream/[patientId]`)
5. ✅ 클라이언트 SSE 구독 로직 구현

### Phase 3: 저장 모드 관리
6. ✅ 데이터베이스 스키마 추가 (`patients.location_save_mode`)
7. ✅ 저장 모드 확인 API 구현
8. ✅ 위치 데이터 수신 시 저장 모드 확인 로직

### Phase 4: UI 통합
9. ✅ 모드 선택 UI 추가
10. ✅ 실시간 모드 데이터 표시
11. ✅ 저장 모드 데이터 표시 (기존 방식)

### Phase 5: 테스트 및 최적화
12. ✅ 실시간 모드 테스트
13. ✅ 저장 모드 테스트
14. ✅ 성능 최적화 (메모리 관리, 연결 관리)

---

## 고려사항

### 1. 메모리 관리
- 실시간 모드에서 클라이언트 메모리에 위치 데이터 저장
- 최대 개수 제한 (예: 100개) 필요
- 오래된 데이터 자동 삭제

### 2. 연결 관리
- SSE 연결 끊김 시 자동 재연결
- 여러 클라이언트 동시 연결 지원
- 연결 해제 시 리소스 정리

### 3. 성능
- 실시간 모드: DB 저장 없어서 성능 향상
- 저장 모드: 기존 방식과 동일
- 이벤트 브로드캐스팅 오버헤드 최소화

### 4. 데이터 일관성
- 실시간 모드에서 DB 저장 안 함
- 저장 모드에서만 DB 저장
- 모드 전환 시 데이터 손실 없음

### 5. 보안
- SSE 스트림 인증 필요
- 환자별 권한 확인
- 토큰 기반 인증

---

## 대안 제안

### 대안 1: 클라이언트 측 필터링

**개념:**
- 모든 데이터는 DB에 저장
- 클라이언트에서 실시간 모드일 때는 최신 데이터만 표시
- 저장 모드일 때는 전체 이력 표시

**장점:**
- 구현 간단
- 데이터 손실 없음

**단점:**
- DB 저장 공간 낭비
- 실시간성이 떨어짐

### 대안 2: 임시 저장소 사용

**개념:**
- 실시간 모드: Redis/메모리에 임시 저장
- 저장 모드: DB에 영구 저장
- TTL 설정으로 자동 삭제

**장점:**
- DB 부하 감소
- 실시간성 보장

**단점:**
- 인프라 추가 필요
- 복잡도 증가

---

## 권장 구현 방안

### 최종 제안: SSE 기반 실시간 모드 + 저장 모드

1. **실시간 모드:**
   - SSE를 통한 실시간 데이터 스트리밍
   - DB 저장 안 함
   - 클라이언트 메모리에 최근 100개만 유지

2. **저장 모드:**
   - 기존 폴링 방식 유지
   - DB 저장 및 조회

3. **모드 선택:**
   - 데이터베이스에 환자별 설정 저장
   - UI에서 모드 전환 가능

4. **데이터 수집:**
   - 모든 데이터는 우선 지도에 표시
   - 저장 모드일 때만 DB 저장

---

## 예상 효과

### 장점
1. ✅ 실시간 모니터링 가능
2. ✅ DB 저장 공간 절약 (실시간 모드)
3. ✅ 사용자 선택권 제공
4. ✅ 성능 향상 (실시간 모드)

### 단점
1. ⚠️ 구현 복잡도 증가
2. ⚠️ 서버 리소스 사용 (SSE 연결)
3. ⚠️ 실시간 모드 데이터 손실 (DB 저장 안 함)

---

## 결론

**권장 구현:**
- SSE 기반 실시간 모드
- 데이터베이스 기반 저장 모드
- 환자별 모드 설정
- 이벤트 브로드캐스팅 시스템

**우선순위:**
1. 높음: 이벤트 브로드캐스팅, SSE 스트림 API
2. 중간: 모드 선택 UI, 저장 모드 관리
3. 낮음: 성능 최적화, 고급 기능

