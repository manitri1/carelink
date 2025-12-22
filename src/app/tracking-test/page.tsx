'use client';

import { useState, useEffect, useRef } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { MapView } from '@/components/dashboard/map-view';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { RefreshCw, MapPin, Download, Upload, Play, Square } from 'lucide-react';
import type { LocationLog } from '@/lib/location/types';
import { useToast } from '@/hooks/use-toast';
import { calculateDistance } from '@/lib/location/filtering';
import { toUserFriendlyError, getErrorFromStatusCode } from '@/lib/utils/error-handler';
import { ErrorDisplay } from '@/components/common/error-display';
import { LoadingState } from '@/components/common/loading-state';
import { ProcessingStatusSteps, type ProcessingStep } from '@/components/tracking/processing-status-steps';
import { ProcessingHistory, type ProcessingHistoryItem } from '@/components/tracking/processing-history';
import { ProcessingStatistics, type ProcessingStatistics as ProcessingStatisticsType } from '@/components/tracking/processing-statistics';

interface TrackingSession {
  deviceId: string;
  startTime: string;
  endTime?: string;
  duration: number; // 초 단위
  refreshInterval: number; // 초 단위
  locations: Array<{
    id: string;
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    batteryLevel?: number;
    timestamp: string;
  }>;
}

export default function TrackingTestPage() {
  const { toast } = useToast();
  const [deviceId, setDeviceId] = useState('simulator-738327');
  const [allLocationData, setAllLocationData] = useState<LocationLog[]>([]); // 전체 데이터
  const [locationData, setLocationData] = useState<LocationLog[]>([]); // 필터링된 데이터
  const [latestLocation, setLatestLocation] = useState<LocationLog | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // 수집 설정
  const [isCollecting, setIsCollecting] = useState(false);
  const [isPaused, setIsPaused] = useState(false); // 수집 일시 중지 상태
  const [collectionStartTime, setCollectionStartTime] = useState<Date | null>(null);
  const [collectionDuration, setCollectionDuration] = useState(600); // 초 단위 (기본 10분)
  const [refreshInterval, setRefreshInterval] = useState(10); // 초 단위
  const [scheduledStartTime, setScheduledStartTime] = useState<string>(''); // 예약 시작 시간 (HH:mm 형식)
  const [includeSimulation, setIncludeSimulation] = useState(false); // 시뮬레이터 데이터 포함 여부
  
  const intervalRef = useRef<number | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  // 처리 상태 관리
  const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([]);
  const [processingHistory, setProcessingHistory] = useState<ProcessingHistoryItem[]>([]);
  const [processingStats, setProcessingStats] = useState<ProcessingStatisticsType>({
    total: 0,
    success: 0,
    failed: 0,
  });

  // 기본 처리 단계 초기화
  const defaultProcessingSteps: ProcessingStep[] = [
    { step: 'receive', label: '1. 수신', status: 'pending' },
    { step: 'parse', label: '2. 파싱', status: 'pending' },
    { step: 'device_lookup', label: '3. 디바이스 조회', status: 'pending' },
    { step: 'broadcast', label: '4. 이벤트 브로드캐스트', status: 'pending' },
    { step: 'save_mode_check', label: '5. 저장 모드 확인', status: 'pending' },
    { step: 'db_save', label: '6. DB 저장', status: 'pending' },
    { step: 'device_update', label: '7. 디바이스 업데이트', status: 'pending' },
  ];

  // fetchProcessingHistory 함수는 제거됨
  // 대신 SSE 스트림을 통해 실시간으로 처리 이력을 받습니다.

  // 실제 위치 데이터 조회 (API 사용, 최적화)
  const fetchLocationData = async () => {
    if (!deviceId.trim()) {
      toast({
        title: '오류',
        description: '디바이스 ID를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      // API URL 구성 (수집 시작 시간 필터링 포함)
      // 시뮬레이터 데이터 포함 여부에 따라 dataSource 파라미터 설정
      const dataSource = includeSimulation ? 'all' : 'real';
      const params = new URLSearchParams({
        limit: '1000',
        dataSource: dataSource, // 'real' | 'simulation' | 'all'
        includeSimulation: includeSimulation ? 'true' : 'false', // 하위 호환성 유지
      });
      
      if (collectionStartTime) {
        params.append('startTime', collectionStartTime.toISOString());
        if (collectionDuration > 0) {
          const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
          params.append('endTime', endTime.toISOString());
        }
      }

      const url = `/api/location/device/${deviceId}?${params.toString()}`;
      console.log('[Tracking Test] API 호출:', url);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        // 캐시 비활성화하여 항상 최신 데이터 조회
        cache: 'no-store',
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        const errorMessage = errorData.error || `HTTP ${response.status}: ${response.statusText}`;
        
        // 404 에러인 경우 더 명확한 메시지 제공
        if (response.status === 404) {
          const error = new Error(`디바이스를 찾을 수 없습니다: ${deviceId}\n\n디바이스가 데이터베이스에 등록되어 있는지 확인해주세요.`);
          (error as any).status = response.status;
          throw error;
        }
        
        const error = new Error(errorMessage);
        (error as any).status = response.status;
        throw error;
      }

      const data = await response.json();
      const locations: LocationLog[] = (data.locations || []).map((log: any) => ({
        id: log.id,
        patientId: log.patientId,
        deviceId: log.deviceId,
        latitude: log.latitude,
        longitude: log.longitude,
        altitude: log.altitude,
        accuracy: log.accuracy,
        speed: log.speed,
        heading: log.heading,
        batteryLevel: log.batteryLevel,
        signalStrength: log.signalStrength,
        timestamp: new Date(log.timestamp),
        createdAt: new Date(log.createdAt),
        isSimulation: log.isSimulation ?? log.is_simulation ?? false,
      }));

      console.log('[Tracking Test] 조회된 데이터:', {
        total: locations.length,
        simulationCount: locations.filter(l => l.isSimulation).length,
        realCount: locations.filter(l => !l.isSimulation).length,
        dataSource,
        includeSimulation,
      });

      console.log('[Tracking Test] API 조회 결과:', {
        received: locations.length,
        collectionStartTime: collectionStartTime?.toISOString(),
      });

      // 처리 이력은 fetchProcessingHistory에서 별도로 조회

      // 전체 데이터 저장
      setAllLocationData(locations);
      setLastUpdated(new Date());

      // 클라이언트 측 추가 필터링 (수집 시간 범위 체크 등)
      filterLocationData(locations);

      // 최신 위치 설정
      if (locations.length > 0) {
        const sorted = [...locations].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLatestLocation(sorted[0]);
      } else {
        setLatestLocation(null);
      }

      if (!isCollecting) {
        const displayCount = collectionStartTime 
          ? locationData.length 
          : locations.length;
        toast({
          title: '조회 완료',
          description: collectionStartTime 
            ? `수집 시작 이후 데이터 ${displayCount}개를 불러왔습니다.`
            : `전체 데이터 ${locations.length}개를 불러왔습니다.`,
        });
      }
    } catch (error) {
      console.error('[Tracking Test] 실제 위치 데이터 조회 오류:', error);
      
      // 에러 발생 시 처리 단계 상태 업데이트
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const status = error instanceof Error && (error as any).status ? (error as any).status : undefined;
      
      // 404 에러인 경우 사용자에게 안내 메시지 표시
      if (status === 404) {
        toast({
          title: '디바이스를 찾을 수 없습니다',
          description: `디바이스 ID "${deviceId}"가 데이터베이스에 등록되어 있지 않습니다.\n\n설정 페이지에서 디바이스를 먼저 등록해주세요.`,
          variant: 'destructive',
          duration: 10000, // 10초간 표시
        });
      }
      
      setProcessingSteps([
        { step: 'receive', label: '1. 수신', status: 'completed', duration: 5 },
        { step: 'parse', label: '2. 파싱', status: 'completed', duration: 10 },
        { step: 'device_lookup', label: '3. 디바이스 조회', status: 'error', error: errorMessage },
        { step: 'broadcast', label: '4. 이벤트 브로드캐스트', status: 'pending' },
        { step: 'save_mode_check', label: '5. 저장 모드 확인', status: 'pending' },
        { step: 'db_save', label: '6. DB 저장', status: 'pending' },
        { step: 'device_update', label: '7. 디바이스 업데이트', status: 'pending' },
      ]);
      const userFriendlyError = status
        ? getErrorFromStatusCode(status, error instanceof Error ? error.message : '알 수 없는 오류')
        : toUserFriendlyError(error);
      
      toast({
        title: '조회 실패',
        description: userFriendlyError.message,
        variant: 'destructive',
        action: userFriendlyError.canRetry ? (
          <button
            onClick={() => fetchLocationData()}
            className="text-xs underline"
          >
            다시 시도
          </button>
        ) : undefined,
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 수집 시작 시간 이후의 데이터만 필터링
  const filterLocationData = (locations: LocationLog[]) => {
    console.log('[Tracking Test] 필터링 시작:', {
      totalLocations: locations.length,
      collectionStartTime: collectionStartTime?.toISOString(),
      collectionDuration,
      isCollecting,
    });

    if (!collectionStartTime) {
      // 수집 시작 시간이 없으면 전체 데이터 표시 (조회 모드)
      console.log('[Tracking Test] 수집 시작 시간이 없어 전체 데이터 표시 (조회 모드)');
      setLocationData(locations);
      if (locations.length > 0) {
        // 시간순으로 정렬하여 가장 최신 데이터를 최신 위치로 설정
        const sorted = [...locations].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLatestLocation(sorted[0]);
      } else {
        setLatestLocation(null);
      }
      return;
    }

    // 서버에서 이미 수집 시작 시간 이후의 데이터만 필터링했으므로,
    // 클라이언트에서는 수집 시간 범위(종료 시간)만 체크
    let filtered = locations;
    
    // 디버깅: 처음 몇 개 데이터의 timestamp 확인
    if (locations.length > 0) {
      console.log('[Tracking Test] 데이터 타임스탬프 확인:', {
        total: locations.length,
        firstDataTime: new Date(locations[0].timestamp).toISOString(),
        lastDataTime: new Date(locations[locations.length - 1].timestamp).toISOString(),
        startTime: collectionStartTime.toISOString(),
      });
    }

    // 수집 지속 시간이 설정되어 있으면 종료 시간도 체크
    if (collectionDuration > 0) {
      const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
      const finalFiltered = filtered.filter(loc => {
        const locTime = new Date(loc.timestamp);
        return locTime <= endTime;
      });
      console.log('[Tracking Test] 수집 시간 범위 내 데이터:', finalFiltered.length, '개', {
        startTime: collectionStartTime.toISOString(),
        endTime: endTime.toISOString(),
      });
      setLocationData(finalFiltered);
      
      // 최신 위치도 필터링된 데이터에서 가져오기
      if (finalFiltered.length > 0) {
        // 시간순으로 정렬하여 가장 최신 데이터를 최신 위치로 설정
        const sorted = [...finalFiltered].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLatestLocation(sorted[0]);
        console.log('[Tracking Test] 최신 위치 설정:', sorted[0].timestamp);
      } else {
        setLatestLocation(null);
        console.log('[Tracking Test] 필터링된 데이터가 없어 최신 위치를 null로 설정');
      }
    } else {
      setLocationData(filtered);
      
      // 최신 위치도 필터링된 데이터에서 가져오기
      if (filtered.length > 0) {
        // 시간순으로 정렬하여 가장 최신 데이터를 최신 위치로 설정
        const sorted = [...filtered].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLatestLocation(sorted[0]);
        console.log('[Tracking Test] 최신 위치 설정:', sorted[0].timestamp);
      } else {
        setLatestLocation(null);
        console.log('[Tracking Test] 필터링된 데이터가 없어 최신 위치를 null로 설정');
      }
    }
  };

  // 수집 시작
  const startCollection = () => {
    if (!deviceId.trim()) {
      toast({
        title: '오류',
        description: '디바이스 ID를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    // 예약 시작 시간이 설정되어 있으면 타이머 설정
    if (scheduledStartTime) {
      const [hours, minutes] = scheduledStartTime.split(':').map(Number);
      const now = new Date();
      const scheduled = new Date();
      scheduled.setHours(hours, minutes, 0, 0);
      
      // 오늘 날짜가 지났으면 내일로 설정
      if (scheduled <= now) {
        scheduled.setDate(scheduled.getDate() + 1);
      }

      const delay = scheduled.getTime() - now.getTime();
      
      toast({
        title: '수집 예약',
        description: `${scheduled.toLocaleString('ko-KR')}에 수집을 시작합니다.`,
      });

      startTimerRef.current = window.setTimeout(() => {
        startCollectionNow();
      }, delay);
    } else {
      startCollectionNow();
    }
  };

  // SSE 스트림 연결 관리
  const eventSourceRef = useRef<EventSource | null>(null);

  // 처리 이력 SSE 스트림 연결
  useEffect(() => {
    if (!isCollecting || !deviceId.trim()) {
      // 수집 중이 아니거나 디바이스 ID가 없으면 연결 종료
      console.log('[Tracking Test] SSE 연결 조건 불만족:', {
        isCollecting,
        deviceId: deviceId.trim(),
      });
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    // 기존 연결이 있으면 먼저 종료
    if (eventSourceRef.current) {
      console.log('[Tracking Test] 기존 SSE 연결 종료');
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // SSE 연결 생성
    const streamUrl = `/api/location/processing-history/stream/${deviceId}`;
    console.log('[Tracking Test] SSE 연결 시도:', streamUrl);
    const eventSource = new EventSource(streamUrl);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log('[Tracking Test] 처리 이력 SSE 연결 성공:', deviceId);
      console.log('[Tracking Test] SSE URL:', `/api/location/processing-history/stream/${deviceId}`);
    };

    eventSource.onmessage = (event) => {
      try {
        console.log('[Tracking Test] SSE 메시지 수신:', event.data.substring(0, 100));
        const data = JSON.parse(event.data);
        console.log('[Tracking Test] 파싱된 데이터 타입:', data.type);
        
        // 연결 확인 메시지
        if (data.type === 'connected') {
          console.log('[Tracking Test] 처리 이력 SSE 연결 확인');
          return;
        }

        // Heartbeat 메시지
        if (data.type === 'heartbeat') {
          console.log('[Tracking Test] SSE Heartbeat 수신');
          return;
        }

        // 초기 데이터
        if (data.type === 'initial') {
          console.log('[Tracking Test] 초기 데이터 수신:', {
            historyCount: data.history?.length || 0,
            hasCurrentProcessing: !!data.currentProcessing,
            hasStatistics: !!data.statistics,
          });
          updateProcessingData(data);
          return;
        }

        // 업데이트 데이터 (외부에서 새로운 위치 데이터가 들어왔을 때만)
        if (data.type === 'update') {
          console.log('[Tracking Test] 새로운 처리 이력 수신:', {
            newItemId: data.newItem?.id,
            historyCount: data.history?.length || 0,
            hasCurrentProcessing: !!data.currentProcessing,
            hasStatistics: !!data.statistics,
          });
          updateProcessingData(data);
        }
      } catch (error) {
        console.error('[Tracking Test] 처리 이력 SSE 데이터 파싱 오류:', error);
        console.error('[Tracking Test] 원본 데이터:', event.data);
      }
    };

    eventSource.onerror = (error) => {
      console.error('[Tracking Test] 처리 이력 SSE 연결 오류:', error);
      console.error('[Tracking Test] EventSource readyState:', eventSource.readyState);
      // readyState: 0 = CONNECTING, 1 = OPEN, 2 = CLOSED
      if (eventSource.readyState === EventSource.CLOSED) {
        console.error('[Tracking Test] SSE 연결이 닫혔습니다. 재연결 시도...');
      }
    };

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [isCollecting, deviceId]);

  // 처리 데이터 업데이트 함수
  const updateProcessingData = (data: any) => {
    // 현재 처리 중인 단계 업데이트
    if (data.currentProcessing) {
      setProcessingSteps(
        data.currentProcessing.steps.map((step: any) => ({
          step: step.step,
          label: step.step === 'receive' ? '1. 수신' :
                 step.step === 'parse' ? '2. 파싱' :
                 step.step === 'device_lookup' ? '3. 디바이스 조회' :
                 step.step === 'broadcast' ? '4. 이벤트 브로드캐스트' :
                 step.step === 'save_mode_check' ? '5. 저장 모드 확인' :
                 step.step === 'db_save' ? '6. DB 저장' :
                 step.step === 'device_update' ? '7. 디바이스 업데이트' :
                 step.step,
          status: step.status,
          duration: step.duration,
          error: step.error,
        }))
      );
    } else {
      setProcessingSteps(defaultProcessingSteps);
    }

    // 처리 이력 업데이트
    if (data.history && Array.isArray(data.history)) {
      const historyItems = data.history.map((item: any) => ({
        id: item.id,
        timestamp: new Date(item.timestamp),
        deviceId: item.deviceId,
        location: item.location,
        steps: item.steps,
        result: item.result,
        totalDuration: item.totalDuration,
      }));
      
      setProcessingHistory(historyItems);

      // 최신 위치 데이터를 트래킹 상태에 반영
      if (historyItems.length > 0 && historyItems[0].location) {
        const latestHistoryItem = historyItems[0];
        const latestLoc: LocationLog = {
          id: latestHistoryItem.id,
          patientId: '',
          deviceId: latestHistoryItem.deviceId,
          latitude: latestHistoryItem.location.latitude,
          longitude: latestHistoryItem.location.longitude,
          altitude: latestHistoryItem.location.altitude,
          accuracy: latestHistoryItem.location.accuracy,
          speed: latestHistoryItem.location.speed,
          heading: undefined,
          batteryLevel: undefined,
          signalStrength: undefined,
          timestamp: new Date(latestHistoryItem.location.timestamp),
          createdAt: latestHistoryItem.timestamp,
          isSimulation: false,
        };
        
        setLatestLocation(latestLoc);
        setLastUpdated(latestHistoryItem.timestamp);
        
        // 위치 데이터 배열에도 추가 (최신 데이터가 맨 앞에)
        setLocationData(prev => {
          const existingIndex = prev.findIndex(loc => loc.id === latestLoc.id);
          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = latestLoc;
            return updated;
          }
          return [latestLoc, ...prev];
        });
        
        // 전체 데이터에도 추가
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
    }

    // 통계 업데이트
    if (data.statistics) {
      setProcessingStats({
        total: data.statistics.total || 0,
        success: data.statistics.success || 0,
        failed: data.statistics.failed || 0,
        averageDuration: data.statistics.averageDuration,
        ratePerMinute: data.statistics.ratePerMinute,
        lastProcessed: data.statistics.lastProcessed ? new Date(data.statistics.lastProcessed) : undefined,
      });
    }
  };

  // 수집 시작 (즉시)
  const startCollectionNow = () => {
    const startTime = new Date();
    console.log('[Tracking Test] 수집 시작:', startTime.toISOString());
    setCollectionStartTime(startTime);
    setIsCollecting(true);
    setIsPaused(false);
    
    // 즉시 한 번 조회 (DB에서 기존 데이터)
    fetchLocationData();
    
    // SSE는 useEffect에서 자동으로 연결됨 (외부에서 데이터가 들어올 때만 업데이트)

    // 수집 지속 시간이 설정되어 있으면 종료 타이머 설정
    if (collectionDuration > 0) {
      endTimerRef.current = window.setTimeout(() => {
        stopCollection();
        toast({
          title: '수집 완료',
          description: `설정된 수집 시간(${Math.floor(collectionDuration / 60)}분)이 경과하여 수집을 종료했습니다.`,
        });
      }, collectionDuration * 1000);
    }

    toast({
      title: '수집 시작',
      description: `${refreshInterval}초 간격으로 위치 데이터를 수집합니다.`,
    });
  };

  // 수집 일시 중지
  const pauseCollection = () => {
    setIsPaused(true);
    
    // 주기적 조회 중지
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    toast({
      title: '수집 일시 중지',
      description: '위치 데이터 수집을 일시 중지했습니다. "수집 시작" 버튼을 눌러 재개할 수 있습니다.',
    });
  };

  // 수집 재개
  const resumeCollection = () => {
    setIsPaused(false);
    
    // 주기적 조회 재개
    if (isCollecting && refreshInterval > 0) {
      intervalRef.current = window.setInterval(() => {
        fetchLocationData();
      }, refreshInterval * 1000);
    }

    toast({
      title: '수집 재개',
      description: '위치 데이터 수집을 재개했습니다.',
    });
  };

  // 수집 중지
  const stopCollection = () => {
    setIsCollecting(false);
    setIsPaused(false);
    
    // SSE 연결 종료 (useEffect에서 자동으로 처리되지만 명시적으로 종료)
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (startTimerRef.current) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    
    if (endTimerRef.current) {
      clearTimeout(endTimerRef.current);
      endTimerRef.current = null;
    }

    toast({
      title: '수집 중지',
      description: `총 ${locationData.length}개의 위치 데이터를 수집했습니다.`,
    });
  };

  // 수집 시작 시간 변경 시 데이터 필터링
  useEffect(() => {
    if (allLocationData.length > 0) {
      filterLocationData(allLocationData);
    }
  }, [collectionStartTime, collectionDuration]);

  // 자동 새로고침 설정 (수집 중일 때만)
  useEffect(() => {
    if (isCollecting && refreshInterval > 0) {
      // intervalRef는 startCollectionNow에서 설정되므로 여기서는 정리만
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    }
  }, [isCollecting, refreshInterval]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
      if (startTimerRef.current) {
        clearTimeout(startTimerRef.current);
        startTimerRef.current = null;
      }
      if (endTimerRef.current) {
        clearTimeout(endTimerRef.current);
        endTimerRef.current = null;
      }
    };
  }, []);

  // 총 거리 계산
  const calculateTotalDistance = (locations: LocationLog[]): number => {
    if (locations.length <= 1) return 0;
    return locations.reduce((sum, loc, idx) => {
      if (idx === 0) return sum;
      return sum + calculateDistance(
        locations[idx - 1].latitude,
        locations[idx - 1].longitude,
        loc.latitude,
        loc.longitude
      );
    }, 0);
  };

  // 파일 저장 (파일명 지정)
  const saveToFile = () => {
    if (locationData.length === 0) {
      toast({
        title: '오류',
        description: '저장할 데이터가 없습니다.',
        variant: 'destructive',
      });
      return;
    }

    const exportData: TrackingSession = {
      deviceId,
      startTime: collectionStartTime?.toISOString() || new Date().toISOString(),
      endTime: collectionStartTime && collectionDuration > 0
        ? new Date(collectionStartTime.getTime() + collectionDuration * 1000).toISOString()
        : undefined,
      duration: collectionDuration,
      refreshInterval: refreshInterval,
      locations: locationData.map(loc => ({
        id: loc.id,
        latitude: loc.latitude,
        longitude: loc.longitude,
        accuracy: loc.accuracy,
        speed: loc.speed,
        batteryLevel: loc.batteryLevel,
        timestamp: loc.timestamp.toISOString(),
      })),
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    
    // 파일명 생성 (디바이스ID_날짜_시간)
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '-');
    const filename = `tracking-${deviceId}-${dateStr}-${timeStr}.json`;
    
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: '저장 완료',
      description: `위치 데이터가 "${filename}" 파일로 저장되었습니다.`,
    });
  };

  // 파일 불러오기
  const loadFromFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const session: TrackingSession = JSON.parse(e.target?.result as string);
        
        // 세션 정보 복원
        setDeviceId(session.deviceId);
        setRefreshInterval(session.refreshInterval || 10);
        setCollectionDuration(session.duration || 600);
        
        if (session.startTime) {
          setCollectionStartTime(new Date(session.startTime));
        }
        
        // 위치 데이터 복원
        const locations: LocationLog[] = session.locations.map((loc) => ({
          id: loc.id,
          patientId: '',
          deviceId: session.deviceId,
          latitude: loc.latitude,
          longitude: loc.longitude,
          accuracy: loc.accuracy,
          speed: loc.speed,
          batteryLevel: loc.batteryLevel,
          timestamp: new Date(loc.timestamp),
          createdAt: new Date(loc.timestamp),
        }));

        setAllLocationData(locations);
        setLocationData(locations);
        
        if (locations.length > 0) {
          setLatestLocation(locations[0]);
        }
        
        setLastUpdated(new Date());

        toast({
          title: '불러오기 완료',
          description: `${locations.length}개의 위치 데이터를 불러왔습니다.`,
        });
      } catch (error) {
        console.error('[Tracking Test] 파일 파싱 오류:', error);
        toast({
          title: '오류',
          description: '파일 형식이 올바르지 않습니다.',
          variant: 'destructive',
        });
      }
    };
    reader.readAsText(file);
    
    // 파일 입력 초기화
    event.target.value = '';
  };

  const totalDistance = calculateTotalDistance(locationData);
  const avgAccuracy = locationData.length > 0
    ? locationData.reduce((sum, loc) => sum + (loc.accuracy || 0), 0) / locationData.length
    : 0;

  return (
    <MainLayout>
      <div className="container mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">트래킹 테스트</h1>
            <p className="text-muted-foreground mt-1">
              디바이스 실제 위치 추적 및 궤적 시각화
            </p>
          </div>
        </div>

        <Tabs defaultValue="control" className="space-y-4">
          <TabsList>
            <TabsTrigger value="control">제어</TabsTrigger>
            <TabsTrigger value="map">지도</TabsTrigger>
            <TabsTrigger value="data">데이터</TabsTrigger>
          </TabsList>

          <TabsContent value="control" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 설정 패널 */}
              <Card>
                <CardHeader>
                  <CardTitle>트래킹 설정</CardTitle>
                  <CardDescription>
                    디바이스 ID를 입력하고 실제 위치 데이터를 조회하세요
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="device-id">디바이스 ID</Label>
                    <Input
                      id="device-id"
                      value={deviceId}
                      onChange={(e) => setDeviceId(e.target.value)}
                      placeholder="예: RF7Y9B6RCFXAMB"
                      disabled={isCollecting || isLoading}
                    />
                  </div>

                  <div className="pt-2 border-t space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="refresh-interval">수집 주기 (초)</Label>
                      <Input
                        id="refresh-interval"
                        type="number"
                        value={refreshInterval}
                        onChange={(e) => setRefreshInterval(Number(e.target.value))}
                        min={5}
                        max={300}
                        disabled={isCollecting || isLoading}
                      />
                      <p className="text-xs text-muted-foreground">
                        최소 5초, 최대 300초
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="collection-duration">수집 시간 (초)</Label>
                      <Input
                        id="collection-duration"
                        type="number"
                        value={collectionDuration}
                        onChange={(e) => setCollectionDuration(Number(e.target.value))}
                        min={0}
                        max={86400}
                        disabled={isCollecting || isLoading}
                      />
                      <p className="text-xs text-muted-foreground">
                        {Math.floor(collectionDuration / 60)}분 {collectionDuration % 60}초 (0이면 무제한)
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="scheduled-start-time">예약 시작 시간 (선택사항)</Label>
                      <Input
                        id="scheduled-start-time"
                        type="time"
                        value={scheduledStartTime}
                        onChange={(e) => setScheduledStartTime(e.target.value)}
                        disabled={isCollecting || isLoading}
                      />
                      <p className="text-xs text-muted-foreground">
                        지정하지 않으면 즉시 시작합니다
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                      <Checkbox
                        id="include-simulation"
                        checked={includeSimulation}
                        onCheckedChange={(checked) => setIncludeSimulation(checked === true)}
                        disabled={isCollecting || isLoading}
                      />
                      <Label
                        htmlFor="include-simulation"
                        className="text-sm font-normal cursor-pointer"
                      >
                        시뮬레이터 데이터 포함
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        시뮬레이터로 생성된 위치 데이터도 함께 조회합니다
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    {!isCollecting ? (
                      <>
                        <Button 
                          onClick={startCollection} 
                          disabled={isLoading || !deviceId.trim()}
                          className="flex-1" 
                          size="lg"
                        >
                          <Play className="mr-2 h-4 w-4" />
                          수집 시작
                        </Button>
                        <Button 
                          onClick={fetchLocationData} 
                          disabled={isLoading || !deviceId.trim()}
                          variant="outline"
                          size="lg"
                        >
                          <RefreshCw className={`mr-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                          조회
                        </Button>
                      </>
                    ) : (
                      <>
                        {isPaused ? (
                          <Button 
                            onClick={resumeCollection} 
                            className="flex-1" 
                            size="lg"
                          >
                            <Play className="mr-2 h-4 w-4" />
                            수집 시작
                          </Button>
                        ) : (
                          <Button 
                            onClick={pauseCollection} 
                            variant="outline"
                            className="flex-1" 
                            size="lg"
                          >
                            <Square className="mr-2 h-4 w-4" />
                            수집 일시 중지
                          </Button>
                        )}
                        <Button 
                          onClick={stopCollection} 
                          variant="destructive"
                          className="flex-1" 
                          size="lg"
                        >
                          <Square className="mr-2 h-4 w-4" />
                          수집 중지
                        </Button>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 상태 패널 */}
              <Card>
                <CardHeader>
                  <CardTitle>트래킹 상태</CardTitle>
                  <CardDescription>현재 조회된 데이터 정보</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">상태</p>
                      <p className="text-lg font-semibold">
                        {isLoading ? (
                          <span className="text-blue-600">조회 중</span>
                        ) : locationData.length > 0 ? (
                          <span className="text-green-600">데이터 있음</span>
                        ) : (
                          <span className="text-muted-foreground">데이터 없음</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">마지막 업데이트</p>
                      <p className="text-lg font-semibold">
                        {lastUpdated 
                          ? lastUpdated.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                          : '-'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">위치 데이터 수</p>
                      <p className="text-lg font-semibold">{locationData.length}개</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">총 이동 거리</p>
                      <p className="text-lg font-semibold">{totalDistance.toFixed(2)}m</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">평균 정확도</p>
                      <p className="text-lg font-semibold">
                        {avgAccuracy > 0 ? avgAccuracy.toFixed(1) : '-'}m
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">수집 상태</p>
                      <p className="text-lg font-semibold">
                        {isCollecting ? (
                          isPaused ? (
                            <span className="text-yellow-600">일시 중지</span>
                          ) : (
                            <span className="text-green-600">수집 중</span>
                          )
                        ) : (
                          <span className="text-muted-foreground">대기 중</span>
                        )}
                      </p>
                    </div>
                    {latestLocation && (
                      <>
                        <div>
                          <p className="text-sm text-muted-foreground">현재 위도</p>
                          <p className="text-lg font-semibold">{latestLocation.latitude.toFixed(6)}</p>
                        </div>
                        <div>
                          <p className="text-sm text-muted-foreground">현재 경도</p>
                          <p className="text-lg font-semibold">{latestLocation.longitude.toFixed(6)}</p>
                        </div>
                      </>
                    )}
                    {collectionStartTime && (
                      <>
                        <div>
                          <p className="text-sm text-muted-foreground">수집 시작 시간</p>
                          <p className="text-lg font-semibold">
                            {collectionStartTime.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </p>
                        </div>
                        {locationData.length === 0 && allLocationData.length > 0 && (
                          <div className="col-span-2">
                            <p className="text-xs text-yellow-600 dark:text-yellow-400">
                              ⚠️ 수집 시작 시간 이후의 데이터가 없습니다. 
                              <br />
                              기존 데이터: {allLocationData.length}개 (모두 수집 시작 시간 이전)
                            </p>
                          </div>
                        )}
                      </>
                    )}
                    {isCollecting && collectionDuration > 0 && collectionStartTime && (
                      <div>
                        <p className="text-sm text-muted-foreground">남은 시간</p>
                        <p className="text-lg font-semibold">
                          {(() => {
                            const elapsed = (Date.now() - collectionStartTime.getTime()) / 1000;
                            const remaining = Math.max(0, collectionDuration - elapsed);
                            return `${Math.floor(remaining / 60)}분 ${Math.floor(remaining % 60)}초`;
                          })()}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* 최신 위치 정보 */}
            {latestLocation && (
              <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                <CardHeader>
                  <CardTitle className="text-lg">최신 위치</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">위도</p>
                      <p className="text-lg font-semibold">{latestLocation.latitude.toFixed(6)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">경도</p>
                      <p className="text-lg font-semibold">{latestLocation.longitude.toFixed(6)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">정확도</p>
                      <p className="text-lg font-semibold">
                        {latestLocation.accuracy?.toFixed(1) || 'N/A'}m
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">시간</p>
                      <p className="text-lg font-semibold">
                        {latestLocation.timestamp.toLocaleString('ko-KR')}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 위치 데이터 처리 상태 */}
            {deviceId && (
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
            {deviceId && processingHistory.length > 0 && (
              <ProcessingHistory history={processingHistory} maxItems={10} />
            )}

            {/* 파일 관리 */}
            <Card>
              <CardHeader>
                <CardTitle>파일 관리</CardTitle>
                <CardDescription>위치 데이터를 파일로 저장하거나 불러올 수 있습니다</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <Button 
                  onClick={saveToFile} 
                  variant="outline" 
                  disabled={locationData.length === 0}
                >
                  <Download className="mr-2 h-4 w-4" />
                  저장
                </Button>
                <label>
                  <Button variant="outline" asChild>
                    <span>
                      <Upload className="mr-2 h-4 w-4" />
                      불러오기
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept=".json"
                    onChange={loadFromFile}
                    className="hidden"
                  />
                </label>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="map" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>위치 궤적 지도</CardTitle>
                <CardDescription>
                  실제 위치 데이터를 지도에 표시합니다
                </CardDescription>
              </CardHeader>
              <CardContent>
                {!collectionStartTime ? (
                  <div className="flex h-[500px] items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MapPin className="mx-auto h-12 w-12 mb-4 opacity-50" />
                      <p>위치 데이터를 조회하려면 먼저 수집을 시작하세요</p>
                      <p className="text-sm mt-2">"제어" 탭에서 "수집 시작" 버튼을 클릭하세요</p>
                    </div>
                  </div>
                ) : locationData.length === 0 ? (
                  <div className="flex h-[500px] items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <MapPin className="mx-auto h-12 w-12 mb-4 opacity-50" />
                      <p>수집 시작 이후의 위치 데이터가 없습니다</p>
                      <p className="text-sm mt-2">
                        수집 시작 시간: {collectionStartTime.toLocaleString('ko-KR')}
                      </p>
                    </div>
                  </div>
                ) : (
                  <MapView
                    location={latestLocation}
                    locations={locationData}
                    height="600px"
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="data" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>위치 데이터</CardTitle>
                    <CardDescription>
                      총 {locationData.length}개의 실제 위치 데이터
                    </CardDescription>
                  </div>
                  {locationData.length > 0 && (
                    <Button onClick={saveToFile} variant="outline" size="sm">
                      <Download className="mr-2 h-4 w-4" />
                      저장
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {!collectionStartTime ? (
                  <div className="text-center py-8">
                    <MapPin className="mx-auto h-12 w-12 mb-4 opacity-50 text-muted-foreground" />
                    <p className="text-muted-foreground">
                      위치 데이터가 없습니다.
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">
                      "제어" 탭에서 "수집 시작" 버튼을 클릭하여 데이터 수집을 시작하세요.
                    </p>
                  </div>
                ) : locationData.length === 0 ? (
                  <div className="text-center py-8">
                    <MapPin className="mx-auto h-12 w-12 mb-4 opacity-50 text-muted-foreground" />
                    <p className="text-muted-foreground">
                      수집 시작 이후의 위치 데이터가 없습니다.
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">
                      수집 시작 시간: {collectionStartTime.toLocaleString('ko-KR')}
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      새로운 위치 데이터가 수집되면 표시됩니다.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[600px] overflow-y-auto">
                    {locationData.map((location, index) => (
                      <div
                        key={location.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">#{index + 1}</span>
                            <span className="text-xs px-2 py-1 rounded bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                              실제 데이터
                            </span>
                            {index === 0 && (
                              <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                최신
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {location.timestamp.toLocaleString('ko-KR')}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            위도: {location.latitude.toFixed(6)}, 경도: {location.longitude.toFixed(6)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            정확도: {location.accuracy?.toFixed(1) || 'N/A'}m
                            {location.speed !== undefined && location.speed !== null && (
                              <>, 속도: {location.speed.toFixed(2)}m/s</>
                            )}
                          </p>
                          {location.batteryLevel !== undefined && (
                            <p className="text-xs text-muted-foreground">
                              배터리: {location.batteryLevel}%
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
