# 보호자 관리 페이지 트래킹 기능 개선 가이드

## 개요

보호자 관리 페이지(`/caregiver`)의 환자 상세 정보에서 `tracking-test`와 `tracking-map` 페이지와 동일한 방식으로 시뮬레이션 데이터를 수집하고 트래킹 정보를 지도에 표시하는 기능을 추가합니다.

## 목표

1. **수집 제어 기능**: 수집 시작/일시 중지/중지 버튼으로 위치 데이터 수집을 제어
2. **실시간 처리 상태 모니터링**: 위치 데이터 처리 단계별 상태, 통계, 처리 이력 표시
3. **수집 기간 필터링**: 수집 시작 시간 이후의 데이터만 지도에 표시
4. **SSE 기반 실시간 업데이트**: Server-Sent Events를 통한 실시간 처리 상태 수신
5. **디바이스 기반 데이터 수집**: 환자에 연결된 디바이스의 위치 데이터 수집

## 현재 상태 분석

### 현재 구현 (`EnhancedPatientDetail`)

```typescript
// carelink/src/components/caregiver/enhanced-patient-detail.tsx
- 실시간 모드/저장 모드 전환 기능
- useLocationStream (SSE) - patientId 기반
- useLocationHistory - patientId 기반
- MapView 컴포넌트로 지도 표시
- 최근 이동 내역 테이블
```

### 개선이 필요한 부분

1. **디바이스 ID 기반 수집**: 현재는 `patientId`로 직접 위치 데이터를 조회하지만, 실제로는 `deviceId`를 통해 데이터를 수집해야 함
2. **수집 제어 기능 부재**: 수집 시작/일시 중지/중지 버튼이 없음
3. **처리 상태 모니터링 부재**: 위치 데이터 처리 단계별 상태, 통계, 처리 이력이 표시되지 않음
4. **수집 기간 필터링 부재**: 수집 시작 시간 이후의 데이터만 표시하는 기능이 없음
5. **SSE 처리 이력 스트림 부재**: `/api/location/processing-history/stream/[deviceId]` 연결이 없음

## 구현 계획

### 1단계: 디바이스 정보 조회 및 상태 관리

#### 1.1 환자에 연결된 디바이스 조회

```typescript
// EnhancedPatientDetail 컴포넌트에 추가
import { findDevicesByPatientId } from '@/lib/location/db';

const [devices, setDevices] = useState<Device[]>([]);
const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

useEffect(() => {
  if (patient?.id) {
    findDevicesByPatientId(patient.id)
      .then(devices => {
        setDevices(devices);
        // 첫 번째 디바이스를 기본 선택
        if (devices.length > 0) {
          setSelectedDeviceId(devices[0].deviceId);
        }
      })
      .catch(err => console.error('디바이스 조회 실패:', err));
  }
}, [patient?.id]);
```

#### 1.2 수집 상태 관리

```typescript
const [isCollecting, setIsCollecting] = useState(false);
const [isPaused, setIsPaused] = useState(false);
const [collectionStartTime, setCollectionStartTime] = useState<Date | null>(null);
const [collectionDuration, setCollectionDuration] = useState<number>(0); // 초 단위
const [refreshInterval, setRefreshInterval] = useState<number>(5); // 초 단위
```

### 2단계: 수집 제어 기능 구현

#### 2.1 수집 시작 함수

```typescript
const startCollectionNow = () => {
  if (!selectedDeviceId) {
    toast({
      title: '디바이스 선택 필요',
      description: '수집할 디바이스를 선택해주세요.',
      variant: 'destructive',
    });
    return;
  }

  const startTime = new Date();
  setCollectionStartTime(startTime);
  setIsCollecting(true);
  setIsPaused(false);
  setCollectionDuration(0);

  // 초기 데이터 조회
  fetchLocationData(startTime);

  // 주기적 데이터 조회 (수집 지속 시간이 설정된 경우)
  if (refreshInterval > 0) {
    const intervalId = setInterval(() => {
      if (!isPaused) {
        fetchLocationData(startTime);
        setCollectionDuration(prev => prev + refreshInterval);
      }
    }, refreshInterval * 1000);

    // 컴포넌트 언마운트 시 정리
    return () => clearInterval(intervalId);
  }
};
```

#### 2.2 수집 일시 중지/재개 함수

```typescript
const pauseCollection = () => {
  setIsPaused(true);
};

const resumeCollection = () => {
  setIsPaused(false);
};
```

#### 2.3 수집 중지 함수

```typescript
const stopCollection = () => {
  setIsCollecting(false);
  setIsPaused(false);
  setCollectionStartTime(null);
  setCollectionDuration(0);
  setLocationData([]);
  setAllLocationData([]);
  setLatestLocation(null);
};
```

### 3단계: 위치 데이터 조회 및 필터링

#### 3.1 위치 데이터 조회 함수

```typescript
const [allLocationData, setAllLocationData] = useState<LocationLog[]>([]);
const [locationData, setLocationData] = useState<LocationLog[]>([]);
const [latestLocation, setLatestLocation] = useState<LocationLog | null>(null);
const [isLoading, setIsLoading] = useState(false);

const fetchLocationData = async (startTime?: Date) => {
  if (!selectedDeviceId) return;

  setIsLoading(true);
  try {
    const params = new URLSearchParams({
      limit: '1000',
      dataSource: 'all', // 실제 데이터와 시뮬레이션 데이터 모두 포함
      includeSimulation: 'true',
    });

    // 수집 시작 시간이 있으면 필터링
    if (startTime) {
      params.append('startTime', startTime.toISOString());
      const endTime = new Date(startTime.getTime() + collectionDuration * 1000);
      params.append('endTime', endTime.toISOString());
    }

    const response = await fetch(`/api/location/device/${selectedDeviceId}?${params}`);
    
    if (!response.ok) {
      throw new Error('위치 데이터 조회 실패');
    }

    const data = await response.json();
    if (data.success && data.data) {
      const processedLocations = processLocationData(data.data);
      setAllLocationData(processedLocations);
      filterLocationData(processedLocations);
    }
  } catch (error) {
    console.error('[Caregiver] 위치 데이터 조회 오류:', error);
    toast({
      title: '위치 데이터 조회 실패',
      description: error instanceof Error ? error.message : '알 수 없는 오류',
      variant: 'destructive',
    });
  } finally {
    setIsLoading(false);
  }
};
```

#### 3.2 데이터 필터링 함수

```typescript
const filterLocationData = (locations: LocationLog[]) => {
  if (!collectionStartTime) {
    // 수집 시작 시간이 없으면 전체 데이터 표시
    setLocationData(locations);
    if (locations.length > 0) {
      const sorted = [...locations].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setLatestLocation(sorted[0]);
    } else {
      setLatestLocation(null);
    }
    return;
  }

  // 수집 시작 시간 이후 데이터만 필터링
  let filtered = locations.filter(loc => 
    new Date(loc.timestamp) >= collectionStartTime
  );

  // 수집 지속 시간이 설정되어 있으면 종료 시간도 체크
  if (collectionDuration > 0) {
    const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
    filtered = filtered.filter(loc => 
      new Date(loc.timestamp) <= endTime
    );
  }

  setLocationData(filtered);

  // 최신 위치 설정
  if (filtered.length > 0) {
    const sorted = [...filtered].sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
    setLatestLocation(sorted[0]);
  } else {
    setLatestLocation(null);
  }
};
```

### 4단계: 실시간 처리 상태 모니터링

#### 4.1 처리 상태 컴포넌트 import

```typescript
import { ProcessingStatusSteps } from '@/components/tracking/processing-status-steps';
import { ProcessingHistory } from '@/components/tracking/processing-history';
import { ProcessingStatistics } from '@/components/tracking/processing-statistics';
```

#### 4.2 처리 상태 상태 관리

```typescript
const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([]);
const [processingHistory, setProcessingHistory] = useState<ProcessingHistoryItem[]>([]);
const [processingStats, setProcessingStats] = useState<ProcessingStatistics | null>(null);

const defaultProcessingSteps: ProcessingStep[] = [
  { step: 'receive', label: '데이터 수신', status: 'pending', duration: 0 },
  { step: 'parse', label: '데이터 파싱', status: 'pending', duration: 0 },
  { step: 'device_lookup', label: '디바이스 조회', status: 'pending', duration: 0 },
  { step: 'broadcast', label: '이벤트 브로드캐스트', status: 'pending', duration: 0 },
  { step: 'save_mode_check', label: '저장 모드 확인', status: 'pending', duration: 0 },
  { step: 'db_save', label: 'DB 저장', status: 'pending', duration: 0 },
  { step: 'device_update', label: '디바이스 업데이트', status: 'pending', duration: 0 },
];
```

#### 4.3 SSE 처리 이력 스트림 연결

```typescript
useEffect(() => {
  if (!selectedDeviceId || !isCollecting) return;

  const eventSource = new EventSource(
    `/api/location/processing-history/stream/${selectedDeviceId}`
  );

  eventSource.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      
      if (data.type === 'initial') {
        updateProcessingData(data);
      } else if (data.type === 'update') {
        updateProcessingData(data);
      }
    } catch (error) {
      console.error('[Caregiver] SSE 데이터 파싱 오류:', error);
    }
  };

  eventSource.onerror = (error) => {
    console.error('[Caregiver] SSE 연결 오류:', error);
    eventSource.close();
  };

  return () => {
    eventSource.close();
  };
}, [selectedDeviceId, isCollecting]);
```

#### 4.4 처리 데이터 업데이트 함수

```typescript
const updateProcessingData = (data: any) => {
  // 처리 단계 상태 업데이트
  if (data.currentProcessing) {
    const steps = defaultProcessingSteps.map(step => {
      const currentStep = data.currentProcessing.steps.find(
        (s: any) => s.step === step.step
      );
      if (currentStep) {
        return {
          ...step,
          status: currentStep.status,
          duration: currentStep.duration || 0,
        };
      }
      return step;
    });
    setProcessingSteps(steps);
  } else {
    // 처리 완료된 경우 최신 이력에서 상태 가져오기
    if (data.history && data.history.length > 0) {
      const latest = data.history[0];
      const steps = defaultProcessingSteps.map(step => {
        const historyStep = latest.steps.find((s: any) => s.step === step.step);
        if (historyStep) {
          return {
            ...step,
            status: historyStep.status,
            duration: historyStep.duration || 0,
          };
        }
        return step;
      });
      setProcessingSteps(steps);
    }
  }

  // 처리 이력 업데이트
  if (data.history) {
    setProcessingHistory(data.history);
  }

  // 통계 업데이트
  if (data.statistics) {
    setProcessingStats({
      ...data.statistics,
      lastProcessed: data.statistics.lastProcessed 
        ? new Date(data.statistics.lastProcessed) 
        : undefined,
    });
  }

  // 최신 위치 업데이트
  if (data.history && data.history.length > 0 && data.history[0].location) {
    const latestItem = data.history[0];
    const latestLoc: LocationLog = {
      id: `proc-${latestItem.id}`,
      patientId: patient?.id || '',
      deviceId: selectedDeviceId,
      latitude: latestItem.location.latitude,
      longitude: latestItem.location.longitude,
      accuracy: latestItem.location.accuracy,
      speed: latestItem.location.speed,
      altitude: latestItem.location.altitude,
      timestamp: new Date(latestItem.timestamp),
      createdAt: new Date(latestItem.timestamp),
      isSimulation: false,
    };

    setLatestLocation(latestLoc);
    
    // 위치 데이터 배열에도 추가
    setLocationData(prev => {
      const existingIndex = prev.findIndex(loc => loc.id === latestLoc.id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = latestLoc;
        return updated;
      }
      return [latestLoc, ...prev];
    });

    setAllLocationData(prev => {
      const existingIndex = prev.findIndex(loc => loc.id === latestLoc.id);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = latestLoc;
        return updated;
      }
      return [latestLoc, ...prev];
    });
  }
};
```

### 5단계: UI 개선

#### 5.1 디바이스 선택 UI

```typescript
{/* 디바이스 선택 */}
{devices.length > 0 && (
  <Card>
    <CardHeader>
      <CardTitle>디바이스 선택</CardTitle>
      <CardDescription>위치 데이터를 수집할 디바이스를 선택하세요</CardDescription>
    </CardHeader>
    <CardContent>
      <Select value={selectedDeviceId} onValueChange={setSelectedDeviceId}>
        <SelectTrigger>
          <SelectValue placeholder="디바이스를 선택하세요" />
        </SelectTrigger>
        <SelectContent>
          {devices.map(device => (
            <SelectItem key={device.id} value={device.deviceId}>
              {device.deviceId} ({device.deviceType})
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </CardContent>
  </Card>
)}
```

#### 5.2 수집 제어 버튼 UI

```typescript
{/* 수집 제어 */}
<Card>
  <CardHeader>
    <CardTitle>위치 데이터 수집</CardTitle>
    <CardDescription>
      {isCollecting 
        ? `수집 중... (${formatDuration(collectionDuration)}초 경과)`
        : '위치 데이터 수집을 시작하세요'}
    </CardDescription>
  </CardHeader>
  <CardContent className="space-y-4">
    {/* 수집 간격 설정 */}
    {!isCollecting && (
      <div className="flex items-center gap-2">
        <Label>수집 간격 (초)</Label>
        <Select 
          value={refreshInterval.toString()} 
          onValueChange={(v) => setRefreshInterval(Number(v))}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="5">5초</SelectItem>
            <SelectItem value="10">10초</SelectItem>
            <SelectItem value="30">30초</SelectItem>
            <SelectItem value="60">60초</SelectItem>
          </SelectContent>
        </Select>
      </div>
    )}

    {/* 수집 제어 버튼 */}
    <div className="flex gap-2">
      {!isCollecting ? (
        <Button onClick={startCollectionNow} disabled={!selectedDeviceId}>
          <Play className="h-4 w-4 mr-2" />
          수집 시작
        </Button>
      ) : (
        <>
          {!isPaused ? (
            <Button onClick={pauseCollection} variant="outline">
              <Pause className="h-4 w-4 mr-2" />
              수집 일시 중지
            </Button>
          ) : (
            <Button onClick={resumeCollection}>
              <Play className="h-4 w-4 mr-2" />
              수집 재개
            </Button>
          )}
          <Button onClick={stopCollection} variant="destructive">
            <StopCircle className="h-4 w-4 mr-2" />
            수집 중지
          </Button>
        </>
      )}
    </div>

    {/* 수집 시작 시간 표시 */}
    {collectionStartTime && (
      <p className="text-sm text-muted-foreground">
        수집 시작: {collectionStartTime.toLocaleString('ko-KR')}
      </p>
    )}
  </CardContent>
</Card>
```

#### 5.3 처리 상태 모니터링 UI

```typescript
{/* 위치 데이터 처리 상태 */}
{selectedDeviceId && isCollecting && (
  <div className="grid gap-6 md:grid-cols-2">
    {/* 처리 단계 상태 */}
    <ProcessingStatusSteps
      steps={processingSteps.length > 0 ? processingSteps : defaultProcessingSteps}
    />

    {/* 처리 통계 */}
    <ProcessingStatistics stats={processingStats} />
  </div>
)}

{/* 최근 처리 이력 */}
{selectedDeviceId && isCollecting && processingHistory.length > 0 && (
  <ProcessingHistory history={processingHistory} maxItems={10} />
)}
```

#### 5.4 지도 표시 조건 개선

```typescript
{/* 이동 경로 지도 */}
<Card>
  <CardHeader>
    <CardTitle>이동 경로 지도</CardTitle>
    <CardDescription>
      {collectionStartTime 
        ? `수집 시작 이후의 위치 데이터를 표시합니다 (${locationData.length}개)`
        : '수집을 시작하면 지도가 표시됩니다'}
    </CardDescription>
  </CardHeader>
  <CardContent>
    {!selectedDeviceId ? (
      <div className="flex items-center justify-center h-[400px] text-muted-foreground">
        <div className="text-center">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>디바이스를 선택해주세요</p>
        </div>
      </div>
    ) : !collectionStartTime ? (
      <div className="flex items-center justify-center h-[400px] text-muted-foreground">
        <div className="text-center">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>위치 데이터를 조회하려면 먼저 수집을 시작하세요</p>
          <p className="text-sm mt-2">"수집 시작" 버튼을 클릭하세요</p>
        </div>
      </div>
    ) : isLoading ? (
      <div className="h-[400px]">
        <LoadingState message="위치 데이터를 불러오는 중..." />
      </div>
    ) : locationData.length === 0 ? (
      <div className="flex items-center justify-center h-[400px] text-muted-foreground">
        <div className="text-center">
          <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>수집 시작 이후의 위치 데이터가 없습니다</p>
          <p className="text-sm mt-2">
            수집 시작 시간: {collectionStartTime.toLocaleString('ko-KR')}
          </p>
        </div>
      </div>
    ) : (
      <div className="h-[400px] rounded-lg overflow-hidden">
        <MapView
          location={latestLocation}
          locations={locationData}
          height="100%"
        />
      </div>
    )}
  </CardContent>
</Card>
```

## 구현 단계별 체크리스트

### Phase 1: 기본 구조 및 상태 관리
- [ ] 디바이스 조회 기능 추가
- [ ] 수집 상태 관리 상태 변수 추가
- [ ] 디바이스 선택 UI 추가

### Phase 2: 수집 제어 기능
- [ ] 수집 시작 함수 구현
- [ ] 수집 일시 중지/재개 함수 구현
- [ ] 수집 중지 함수 구현
- [ ] 수집 제어 버튼 UI 추가

### Phase 3: 데이터 조회 및 필터링
- [ ] 위치 데이터 조회 함수 구현
- [ ] 데이터 필터링 함수 구현
- [ ] 수집 기간 필터링 로직 추가

### Phase 4: 실시간 처리 상태 모니터링
- [ ] 처리 상태 컴포넌트 import
- [ ] SSE 처리 이력 스트림 연결
- [ ] 처리 데이터 업데이트 함수 구현
- [ ] 처리 상태 모니터링 UI 추가

### Phase 5: UI 개선 및 통합
- [ ] 지도 표시 조건 개선
- [ ] 수집 상태 표시 UI 추가
- [ ] 에러 처리 및 사용자 피드백 추가

## 주의사항

1. **디바이스 ID 기반 수집**: 환자에 연결된 디바이스가 없으면 수집할 수 없으므로, 디바이스 선택 UI를 필수로 표시해야 합니다.

2. **수집 시작 시간 필터링**: 수집 시작 시간 이후의 데이터만 표시하므로, 기존 DB 데이터는 수집 시작 전에는 표시되지 않습니다.

3. **SSE 연결 관리**: 컴포넌트 언마운트 시 SSE 연결을 반드시 종료해야 합니다.

4. **에러 처리**: 디바이스 조회 실패, 위치 데이터 조회 실패, SSE 연결 실패 등에 대한 적절한 에러 처리가 필요합니다.

5. **성능 최적화**: 주기적 데이터 조회 시 불필요한 요청을 방지하기 위해 `isPaused` 상태를 적절히 활용해야 합니다.

## 참고 파일

- `carelink/src/app/tracking-test/page.tsx` - 수집 제어 및 처리 상태 모니터링 참고
- `carelink/src/app/tracking-map/page.tsx` - 지도 표시 및 데이터 필터링 참고
- `carelink/src/components/tracking/processing-status-steps.tsx` - 처리 단계 상태 컴포넌트
- `carelink/src/components/tracking/processing-history.tsx` - 처리 이력 컴포넌트
- `carelink/src/components/tracking/processing-statistics.tsx` - 처리 통계 컴포넌트
- `carelink/src/lib/location/db.ts` - `findDevicesByPatientId` 함수

## 예상 결과

구현 완료 후 보호자 관리 페이지에서:

1. 환자에 연결된 디바이스를 선택할 수 있습니다.
2. 수집 시작/일시 중지/중지 버튼으로 위치 데이터 수집을 제어할 수 있습니다.
3. 수집 시작 시간 이후의 데이터만 지도에 표시됩니다.
4. 실시간으로 위치 데이터 처리 상태, 통계, 처리 이력을 확인할 수 있습니다.
5. `tracking-test`와 `tracking-map` 페이지와 동일한 방식으로 트래킹 정보를 확인할 수 있습니다.

