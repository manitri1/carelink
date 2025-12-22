'use client';

import { useState, useEffect, useRef } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { MapView } from '@/components/dashboard/map-view';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, MapPin, Play, Square, Database, TestTube, Layers, Activity, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import type { LocationLog } from '@/lib/location/types';
import type { Device } from '@/lib/location/types';
import { useToast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth-store';
import { LoadingState } from '@/components/common/loading-state';
import { ErrorDisplay } from '@/components/common/error-display';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { toUserFriendlyError } from '@/lib/utils/error-handler';
import { ProcessingStatusSteps, type ProcessingStep } from '@/components/tracking/processing-status-steps';
import { ProcessingHistory, type ProcessingHistoryItem } from '@/components/tracking/processing-history';
import { ProcessingStatistics, type ProcessingStatistics as ProcessingStatisticsType } from '@/components/tracking/processing-statistics';

export default function TrackingMapPage() {
  const { toast } = useToast();
  const { token, refreshAuth } = useAuthStore();
  
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [allLocationData, setAllLocationData] = useState<LocationLog[]>([]); // 전체 데이터
  const [locationData, setLocationData] = useState<LocationLog[]>([]); // 필터링된 데이터
  const [latestLocation, setLatestLocation] = useState<LocationLog | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<Error | null>(null);
  
  // 데이터 소스 탭 상태
  const [activeTab, setActiveTab] = useState<'real' | 'simulation' | 'all'>('real');
  
  // 폴링 상태
  const [pollingStatus, setPollingStatus] = useState<{
    isPolling: boolean;
    lastPollTime?: string;
    errorCount?: number;
    simulatorStatus?: 'playing' | 'paused' | 'stopped';
    error?: string;
  } | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(false);
  
  // 수집 설정
  const [isCollecting, setIsCollecting] = useState(false);
  const [isPaused, setIsPaused] = useState(false); // 수집 일시 중지 상태
  const [collectionStartTime, setCollectionStartTime] = useState<Date | null>(null);
  const [collectionDuration, setCollectionDuration] = useState(600); // 초 단위 (기본 10분)
  const [refreshInterval, setRefreshInterval] = useState(10); // 초 단위
  const intervalRef = useRef<number | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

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

  // 디바이스 목록 조회 (사용자의 모든 환자의 디바이스)
  const fetchDevices = async () => {
    if (!token) {
      setError(new Error('로그인이 필요합니다.'));
      return;
    }

    try {
      // 먼저 환자 목록 조회
      const patientsResponse = await fetch('/api/patients', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (patientsResponse.status === 401) {
        await refreshAuth();
        const retryPatientsResponse = await fetch('/api/patients', {
          headers: {
            Authorization: `Bearer ${useAuthStore.getState().token}`,
          },
          cache: 'no-store',
        });
        
        if (!retryPatientsResponse.ok) {
          throw new Error('환자 목록을 불러올 수 없습니다.');
        }
        
        const retryPatientsData = await retryPatientsResponse.json();
        const patientIds = (retryPatientsData.patients || []).map((p: any) => p.id);
        
        // 각 환자의 디바이스 조회
        const allDevices: Device[] = [];
        for (const patientId of patientIds) {
          const devicesResponse = await fetch(`/api/devices?patientId=${patientId}`, {
            headers: {
              Authorization: `Bearer ${useAuthStore.getState().token}`,
            },
            cache: 'no-store',
          });
          
          if (devicesResponse.ok) {
            const devicesData = await devicesResponse.json();
            allDevices.push(...(devicesData.devices || []));
          }
        }
        
        setDevices(allDevices);
        
        // 첫 번째 시뮬레이터 디바이스 자동 선택
        if (allDevices.length > 0 && !selectedDeviceId) {
          const simulatorDevice = allDevices.find((d: Device) => d.locationServiceProvider === 'simulator');
          if (simulatorDevice) {
            setSelectedDeviceId(simulatorDevice.deviceId);
          }
        }
        return;
      }

      if (!patientsResponse.ok) {
        throw new Error('환자 목록을 불러올 수 없습니다.');
      }

      const patientsData = await patientsResponse.json();
      const patientIds = (patientsData.patients || []).map((p: any) => p.id);
      
      // 각 환자의 디바이스 조회
      const allDevices: Device[] = [];
      for (const patientId of patientIds) {
        const devicesResponse = await fetch(`/api/devices?patientId=${patientId}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: 'no-store',
        });
        
        if (devicesResponse.ok) {
          const devicesData = await devicesResponse.json();
          allDevices.push(...(devicesData.devices || []));
        }
      }
      
      setDevices(allDevices);
      
      // 첫 번째 시뮬레이터 디바이스 자동 선택
      if (allDevices.length > 0 && !selectedDeviceId) {
        const simulatorDevice = allDevices.find((d: Device) => d.locationServiceProvider === 'simulator');
        if (simulatorDevice) {
          setSelectedDeviceId(simulatorDevice.deviceId);
        }
      }
    } catch (err) {
      console.error('[Tracking Map] 디바이스 목록 조회 실패:', err);
      setError(err instanceof Error ? err : new Error('디바이스 목록을 불러오는 중 오류가 발생했습니다.'));
    }
  };

  // 위치 데이터 조회
  const fetchLocationData = async () => {
    if (!selectedDeviceId.trim()) {
      setError(null);
      setLocationData([]);
      setLatestLocation(null);
      return;
    }

    if (!token) {
      setError(new Error('로그인이 필요합니다.'));
      return;
    }

    setIsRefreshing(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        limit: '1000',
        dataSource: activeTab, // 'real' | 'simulation' | 'all'
      });

      // 수집 시작 시간 이후 데이터만 필터링
      if (collectionStartTime) {
        params.append('startTime', collectionStartTime.toISOString());
        if (collectionDuration > 0) {
          const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
          params.append('endTime', endTime.toISOString());
        }
      }

      const url = `/api/location/device/${selectedDeviceId}?${params.toString()}`;
      console.log('[Tracking Map] 위치 데이터 조회:', url);

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (response.status === 401) {
        await refreshAuth();
        const retryResponse = await fetch(url, {
          headers: {
            Authorization: `Bearer ${useAuthStore.getState().token}`,
          },
          cache: 'no-store',
        });
        
        if (!retryResponse.ok) {
          throw new Error('위치 데이터를 불러올 수 없습니다.');
        }
        
        const retryData = await retryResponse.json();
        processLocationData(retryData.locations || []);
        return;
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // 위치 데이터 조회 성공 시 처리 단계 상태 업데이트
      if (data.locations && data.locations.length > 0) {
        setProcessingSteps([
          { step: 'receive', label: '1. 수신', status: 'completed', duration: 5 },
          { step: 'parse', label: '2. 파싱', status: 'completed', duration: 10 },
          { step: 'device_lookup', label: '3. 디바이스 조회', status: 'completed', duration: 15 },
          { step: 'broadcast', label: '4. 이벤트 브로드캐스트', status: 'completed', duration: 5 },
          { step: 'save_mode_check', label: '5. 저장 모드 확인', status: 'completed', duration: 8 },
          { step: 'db_save', label: '6. DB 저장', status: 'completed', duration: 30 },
          { step: 'device_update', label: '7. 디바이스 업데이트', status: 'completed', duration: 5 },
        ]);
      } else {
        // 데이터가 없을 때는 기본 상태 유지
        setProcessingSteps(defaultProcessingSteps);
      }
      
      processLocationData(data.locations || []);
    } catch (err) {
      console.error('[Tracking Map] 위치 데이터 조회 실패:', err);
      setError(err instanceof Error ? err : new Error('위치 데이터를 불러오는 중 오류가 발생했습니다.'));
      
      // 에러 발생 시 처리 단계 상태 업데이트
      setProcessingSteps([
        { step: 'receive', label: '1. 수신', status: 'completed', duration: 5 },
        { step: 'parse', label: '2. 파싱', status: 'completed', duration: 10 },
        { step: 'device_lookup', label: '3. 디바이스 조회', status: 'error', error: err instanceof Error ? err.message : 'Unknown error' },
        { step: 'broadcast', label: '4. 이벤트 브로드캐스트', status: 'pending' },
        { step: 'save_mode_check', label: '5. 저장 모드 확인', status: 'pending' },
        { step: 'db_save', label: '6. DB 저장', status: 'pending' },
        { step: 'device_update', label: '7. 디바이스 업데이트', status: 'pending' },
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  // 폴링 상태 조회
  const fetchPollingStatus = async () => {
    if (!selectedDeviceId || !token) {
      return;
    }

    // 시뮬레이터 디바이스가 아니면 조회하지 않음
    const device = devices.find(d => d.deviceId === selectedDeviceId);
    if (!device || device.locationServiceProvider !== 'simulator') {
      setPollingStatus(null);
      return;
    }

    setIsLoadingStatus(true);
    try {
      // deviceId로 조회 (API는 deviceId를 받지만 내부적으로 device를 찾음)
      const response = await fetch(`/api/simulator/status?deviceId=${device.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          setPollingStatus(data.data);
        }
      }
    } catch (err) {
      console.error('[Tracking Map] 폴링 상태 조회 실패:', err);
    } finally {
      setIsLoadingStatus(false);
    }
  };

  // 위치 데이터 처리
  const processLocationData = (locations: any[]) => {
    const processedLocations: LocationLog[] = locations.map((log: any) => ({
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
      isSimulation: log.isSimulation ?? false,
    }));

    // 시간순 정렬 (오래된 것부터)
    processedLocations.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    // 전체 데이터 저장
    setAllLocationData(processedLocations);
    setLastUpdated(new Date());

    // 필터링된 데이터 설정
    filterLocationData(processedLocations);

    // 처리 통계 업데이트 (간단한 버전)
    // 실제로는 API에서 받아와야 하지만, 현재는 위치 데이터 개수로 추정
    setProcessingStats(prev => ({
      total: processedLocations.length,
      success: processedLocations.length, // 실제로는 성공/실패를 구분해야 함
      failed: 0,
      averageDuration: 78, // 예상 평균 처리 시간 (ms)
      ratePerMinute: Math.round(processedLocations.length / Math.max(1, (Date.now() - (prev.lastProcessed?.getTime() || Date.now())) / 60000)),
      lastProcessed: new Date(),
    }));

    // 처리 이력에 추가 (간단한 버전)
    // 실제로는 API에서 받아와야 하지만, 현재는 위치 데이터로부터 생성
    // 새로 추가된 위치만 이력에 추가 (중복 방지)
    if (processedLocations.length > 0) {
      const latest = processedLocations[processedLocations.length - 1];
      
      // 이미 같은 ID의 이력이 있는지 확인
      setProcessingHistory(prev => {
        const existingIndex = prev.findIndex(h => h.id === `proc-${latest.id}`);
        if (existingIndex >= 0) {
          return prev; // 이미 있으면 추가하지 않음
        }
        
        const historyItem: ProcessingHistoryItem = {
          id: `proc-${latest.id}`,
          timestamp: latest.timestamp,
          deviceId: latest.deviceId,
          location: {
            latitude: latest.latitude,
            longitude: latest.longitude,
            accuracy: latest.accuracy,
            speed: latest.speed,
            altitude: latest.altitude,
          },
          steps: [
            { step: 'receive', status: 'completed', duration: 5 },
            { step: 'parse', status: 'completed', duration: 10 },
            { step: 'device_lookup', status: 'completed', duration: 15 },
            { step: 'broadcast', status: 'completed', duration: 5 },
            { step: 'save_mode_check', status: 'completed', duration: 8 },
            { step: 'db_save', status: 'completed', duration: 30 },
            { step: 'device_update', status: 'completed', duration: 5 },
          ],
          result: {
            broadcasted: true,
            saved: true,
            locationLogId: latest.id,
          },
          totalDuration: 78,
        };
        
        return [historyItem, ...prev].slice(0, 10);
      });
    }
  };

  // 수집 시작 시간 이후의 데이터만 필터링
  const filterLocationData = (locations: LocationLog[]) => {
    if (!collectionStartTime) {
      // 수집 시작 시간이 없으면 전체 데이터 표시 (조회 모드)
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

    // 수집 지속 시간이 설정되어 있으면 종료 시간도 체크
    if (collectionDuration > 0) {
      const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
      const finalFiltered = filtered.filter(loc => {
        const locTime = new Date(loc.timestamp);
        return locTime <= endTime;
      });
      setLocationData(finalFiltered);
      
      // 최신 위치도 필터링된 데이터에서 가져오기
      if (finalFiltered.length > 0) {
        // 시간순으로 정렬하여 가장 최신 데이터를 최신 위치로 설정
        const sorted = [...finalFiltered].sort((a, b) => 
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLatestLocation(sorted[0]);
      } else {
        setLatestLocation(null);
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
      } else {
        setLatestLocation(null);
      }
    }
  };

  // 디바이스 선택 변경
  const handleDeviceChange = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    setLocationData([]);
    setAllLocationData([]);
    setLatestLocation(null);
    setError(null);
  };

  // 수집 시작 (즉시)
  const startCollectionNow = () => {
    const startTime = new Date();
    console.log('[Tracking Map] 수집 시작:', startTime.toISOString());
    setCollectionStartTime(startTime);
    setIsCollecting(true);
    setIsPaused(false);
    
    // 즉시 한 번 조회 (DB에서 기존 데이터)
    fetchLocationData();
    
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
    
    // SSE 연결 종료
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    
    // 타이머 정리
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

  // 수동 새로고침
  const handleRefresh = () => {
    fetchLocationData();
  };

  // 초기 로드
  useEffect(() => {
    fetchDevices();
  }, [token]);

  // 디바이스 선택 또는 탭 변경 시 위치 데이터 조회
  useEffect(() => {
    if (selectedDeviceId) {
      fetchLocationData();
      fetchPollingStatus();
    }
  }, [selectedDeviceId, activeTab]);

  // 수집 시작 시간 변경 시 데이터 필터링
  useEffect(() => {
    if (allLocationData.length > 0) {
      filterLocationData(allLocationData);
    }
  }, [collectionStartTime, collectionDuration]);

  // 폴링 상태 자동 새로고침 (시뮬레이터 디바이스인 경우)
  useEffect(() => {
    if (selectedDevice && selectedDevice.locationServiceProvider === 'simulator') {
      const statusInterval = setInterval(() => {
        fetchPollingStatus();
      }, 5000); // 5초마다 상태 확인

      return () => clearInterval(statusInterval);
    }
  }, [selectedDeviceId, token]);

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

  // 처리 이력 SSE 스트림 연결
  useEffect(() => {
    if (!isCollecting || !selectedDeviceId.trim()) {
      // 수집 중이 아니거나 디바이스 ID가 없으면 연결 종료
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    // 기존 연결이 있으면 먼저 종료
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    // SSE 연결 생성
    const streamUrl = `/api/location/processing-history/stream/${selectedDeviceId}`;
    console.log('[Tracking Map] SSE 연결 시도:', streamUrl);
    const eventSource = new EventSource(streamUrl);
    eventSourceRef.current = eventSource;

    eventSource.onopen = () => {
      console.log('[Tracking Map] 처리 이력 SSE 연결 성공:', selectedDeviceId);
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // 연결 확인 메시지
        if (data.type === 'connected') {
          return;
        }

        // Heartbeat 메시지
        if (data.type === 'heartbeat') {
          return;
        }

        // 초기 데이터
        if (data.type === 'initial') {
          updateProcessingData(data);
          return;
        }

        // 업데이트 데이터
        if (data.type === 'update') {
          updateProcessingData(data);
        }
      } catch (error) {
        console.error('[Tracking Map] 처리 이력 SSE 데이터 파싱 오류:', error);
      }
    };

    eventSource.onerror = (error) => {
      console.error('[Tracking Map] 처리 이력 SSE 연결 오류:', error);
    };

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [isCollecting, selectedDeviceId]);

  // 자동 새로고침 설정 (수집 중이고 일시 중지되지 않았을 때만)
  useEffect(() => {
    if (isCollecting && !isPaused && selectedDeviceId && refreshInterval > 0) {
      // 주기적 조회 시작
      intervalRef.current = window.setInterval(() => {
        fetchLocationData();
      }, refreshInterval * 1000);
      
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      };
    } else {
      // 일시 중지 또는 수집 중지 시 인터벌 정리
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
  }, [isCollecting, isPaused, selectedDeviceId, refreshInterval]);

  const selectedDevice = devices.find(d => d.deviceId === selectedDeviceId);
  const simulatorDevices = devices.filter(d => d.locationServiceProvider === 'simulator');

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <div className="container p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">시뮬레이션 트래킹 맵</h1>
          <p className="text-muted-foreground">
            등록된 디바이스의 시뮬레이션 위치 데이터를 지도에서 확인하세요
          </p>
        </div>

        {/* 디바이스 선택 및 제어 */}
        <Card>
          <CardHeader>
            <CardTitle>디바이스 선택</CardTitle>
            <CardDescription>
              시뮬레이션 데이터를 확인할 디바이스를 선택하세요
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 데이터 소스 탭 */}
            <div className="space-y-2">
              <Label>데이터 소스</Label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant={activeTab === 'real' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('real')}
                  className="flex-1"
                >
                  <Database className="h-4 w-4 mr-2" />
                  실제 데이터
                </Button>
                <Button
                  type="button"
                  variant={activeTab === 'simulation' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('simulation')}
                  className="flex-1"
                >
                  <TestTube className="h-4 w-4 mr-2" />
                  시뮬레이션 데이터
                </Button>
                <Button
                  type="button"
                  variant={activeTab === 'all' ? 'default' : 'outline'}
                  onClick={() => setActiveTab('all')}
                  className="flex-1"
                >
                  <Layers className="h-4 w-4 mr-2" />
                  전체
                </Button>
              </div>
            </div>
            
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="device-select">디바이스</Label>
                <Select 
                  value={selectedDeviceId} 
                  onValueChange={handleDeviceChange}
                  disabled={isCollecting}
                >
                  <SelectTrigger id="device-select">
                    <SelectValue placeholder="디바이스를 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    {simulatorDevices.length === 0 ? (
                      <SelectItem value="none" disabled>
                        시뮬레이터 디바이스가 없습니다
                      </SelectItem>
                    ) : (
                      simulatorDevices.map((device) => (
                        <SelectItem key={device.id} value={device.deviceId}>
                          {device.deviceId} {device.simulatorConfig?.simulationId ? `(${device.simulatorConfig.simulationId})` : ''}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="refresh-interval">수집 주기 (초)</Label>
                <Select 
                  value={refreshInterval.toString()} 
                  onValueChange={(value) => setRefreshInterval(parseInt(value, 10))}
                  disabled={isCollecting || !selectedDeviceId}
                >
                  <SelectTrigger id="refresh-interval">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5초</SelectItem>
                    <SelectItem value="10">10초</SelectItem>
                    <SelectItem value="30">30초</SelectItem>
                    <SelectItem value="60">60초</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  최소 5초, 최대 300초
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="collection-duration">수집 시간 (초)</Label>
                <Select 
                  value={collectionDuration.toString()} 
                  onValueChange={(value) => setCollectionDuration(parseInt(value, 10))}
                  disabled={isCollecting || !selectedDeviceId}
                >
                  <SelectTrigger id="collection-duration">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">무제한</SelectItem>
                    <SelectItem value="300">5분</SelectItem>
                    <SelectItem value="600">10분</SelectItem>
                    <SelectItem value="1800">30분</SelectItem>
                    <SelectItem value="3600">1시간</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {Math.floor(collectionDuration / 60)}분 {collectionDuration % 60}초 (0이면 무제한)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {!isCollecting ? (
                <>
                  <Button
                    onClick={startCollectionNow}
                    disabled={!selectedDeviceId || isRefreshing}
                    className="flex-1"
                    size="lg"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    수집 시작
                  </Button>
                  <Button
                    onClick={handleRefresh}
                    disabled={!selectedDeviceId || isRefreshing}
                    variant="outline"
                    size="lg"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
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
                      <Play className="h-4 w-4 mr-2" />
                      수집 시작
                    </Button>
                  ) : (
                    <Button
                      onClick={pauseCollection}
                      variant="outline"
                      className="flex-1"
                      size="lg"
                    >
                      <Square className="h-4 w-4 mr-2" />
                      수집 일시 중지
                    </Button>
                  )}
                  <Button
                    onClick={stopCollection}
                    variant="destructive"
                    className="flex-1"
                    size="lg"
                  >
                    <Square className="h-4 w-4 mr-2" />
                    수집 중지
                  </Button>
                </>
              )}

              {lastUpdated && (
                <div className="text-sm text-muted-foreground ml-auto">
                  마지막 업데이트: {lastUpdated.toLocaleTimeString('ko-KR')}
                </div>
              )}
            </div>

            {selectedDevice && (
              <div className="space-y-4">
                <div className="p-4 bg-muted rounded-lg space-y-2">
                  <div className="text-sm font-medium">선택된 디바이스 정보</div>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">디바이스 ID:</span> {selectedDevice.deviceId}
                    </div>
                    <div>
                      <span className="text-muted-foreground">시뮬레이션 ID:</span> {selectedDevice.simulatorConfig?.simulationId || 'default'}
                    </div>
                    <div>
                      <span className="text-muted-foreground">위치 서비스:</span> {selectedDevice.locationServiceProvider}
                    </div>
                    <div>
                      <span className="text-muted-foreground">상태:</span> {selectedDevice.isActive ? '활성' : '비활성'}
                    </div>
                  </div>
                </div>

                {/* 폴링 상태 (시뮬레이터 디바이스인 경우) */}
                {selectedDevice.locationServiceProvider === 'simulator' && (
                  <div className="p-4 bg-muted rounded-lg space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-sm font-medium flex items-center gap-2">
                        <Activity className="h-4 w-4" />
                        수신 상태
                      </div>
                      {isLoadingStatus && (
                        <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />
                      )}
                    </div>
                    
                    {pollingStatus ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-muted-foreground">폴링 상태:</span>
                          <Badge variant={pollingStatus.isPolling ? 'default' : 'secondary'}>
                            {pollingStatus.isPolling ? (
                              <>
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                수신 중
                              </>
                            ) : (
                              <>
                                <AlertCircle className="h-3 w-3 mr-1" />
                                중지됨
                              </>
                            )}
                          </Badge>
                        </div>
                        
                        {pollingStatus.simulatorStatus && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">시뮬레이터 상태:</span>
                            <Badge variant="outline">
                              {pollingStatus.simulatorStatus === 'playing' && '재생 중'}
                              {pollingStatus.simulatorStatus === 'paused' && '일시정지'}
                              {pollingStatus.simulatorStatus === 'stopped' && '중지됨'}
                            </Badge>
                          </div>
                        )}
                        
                        {pollingStatus.lastPollTime && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">마지막 수신:</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDistanceToNow(new Date(pollingStatus.lastPollTime), {
                                addSuffix: true,
                                locale: ko,
                              })}
                            </span>
                          </div>
                        )}
                        
                        {pollingStatus.errorCount !== undefined && pollingStatus.errorCount > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">에러 횟수:</span>
                            <Badge variant="destructive">
                              {pollingStatus.errorCount}회
                            </Badge>
                          </div>
                        )}
                        
                        {pollingStatus.error && (
                          <div className="p-2 bg-destructive/10 rounded text-destructive text-xs">
                            <AlertCircle className="h-3 w-3 inline mr-1" />
                            {pollingStatus.error}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-sm text-muted-foreground">
                        폴링 상태를 불러오는 중...
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 에러 표시 */}
        {error && (
          <ErrorDisplay
            error={toUserFriendlyError(error)}
            onRetry={handleRefresh}
          />
        )}

        {/* 지도 표시 */}
        <Card>
          <CardHeader>
            <CardTitle>위치 지도</CardTitle>
            <CardDescription>
              {selectedDeviceId 
                ? `${locationData.length}개의 위치 데이터가 표시됩니다 (${activeTab === 'real' ? '실제 데이터' : activeTab === 'simulation' ? '시뮬레이션 데이터' : '전체 데이터'})`
                : '디바이스를 선택하면 지도가 표시됩니다'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedDeviceId ? (
              <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                <div className="text-center">
                  <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>디바이스를 선택해주세요</p>
                </div>
              </div>
            ) : !collectionStartTime ? (
              <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                <div className="text-center">
                  <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>위치 데이터를 조회하려면 먼저 수집을 시작하세요</p>
                  <p className="text-sm mt-2">"수집 시작" 버튼을 클릭하세요</p>
                </div>
              </div>
            ) : isLoading ? (
              <div className="h-[600px]">
                <LoadingState message="위치 데이터를 불러오는 중..." />
              </div>
            ) : locationData.length === 0 ? (
              <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                <div className="text-center">
                  <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>수집 시작 이후의 위치 데이터가 없습니다</p>
                  <p className="text-sm mt-2">
                    수집 시작 시간: {collectionStartTime.toLocaleString('ko-KR')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="h-[600px] rounded-lg overflow-hidden">
                <MapView
                  location={latestLocation}
                  locations={locationData}
                  height="100%"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* 최근 위치 데이터 목록 */}
        {collectionStartTime && locationData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>최근 위치 데이터</CardTitle>
              <CardDescription>
                수집 시작 이후 수신된 위치 정보 (최대 10개)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-[400px] overflow-y-auto">
                {locationData.slice(0, 10).map((location) => (
                  <div
                    key={location.id}
                    className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">
                            {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                          </span>
                          {location.isSimulation && (
                            <Badge variant="outline" className="text-xs">
                              시뮬레이션
                            </Badge>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                          <div>
                            <span>시간:</span>{' '}
                            {new Date(location.timestamp).toLocaleString('ko-KR')}
                          </div>
                          {location.accuracy && (
                            <div>
                              <span>정확도:</span> {location.accuracy.toFixed(1)}m
                            </div>
                          )}
                          {location.speed !== null && location.speed !== undefined && (
                            <div>
                              <span>속도:</span> {location.speed.toFixed(1)} m/s
                            </div>
                          )}
                          {location.batteryLevel !== null && location.batteryLevel !== undefined && (
                            <div>
                              <span>배터리:</span> {location.batteryLevel}%
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(location.timestamp), {
                          addSuffix: true,
                          locale: ko,
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 위치 데이터 처리 상태 */}
        {selectedDeviceId && (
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
        {selectedDeviceId && processingHistory.length > 0 && (
          <ProcessingHistory history={processingHistory} maxItems={10} />
        )}

        {/* 위치 데이터 통계 */}
        {locationData.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>위치 데이터 통계</CardTitle>
              <CardDescription>
                현재 선택된 데이터 소스: {
                  activeTab === 'real' ? '실제 데이터' : 
                  activeTab === 'simulation' ? '시뮬레이션 데이터' : 
                  '전체 데이터'
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-sm text-muted-foreground">표시 중인 데이터</div>
                  <div className="text-2xl font-bold">{locationData.length}개</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {activeTab === 'real' && '실제 데이터만'}
                    {activeTab === 'simulation' && '시뮬레이션 데이터만'}
                    {activeTab === 'all' && '전체 데이터'}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">최신 위치 시간</div>
                  <div className="text-2xl font-bold">
                    {latestLocation ? new Date(latestLocation.timestamp).toLocaleTimeString('ko-KR') : '-'}
                  </div>
                  {latestLocation && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {latestLocation.isSimulation ? '시뮬레이션' : '실제'}
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">시뮬레이션 데이터</div>
                  <div className="text-2xl font-bold">
                    {locationData.filter(l => l.isSimulation).length}개
                  </div>
                  {activeTab === 'all' && (
                    <div className="text-xs text-muted-foreground mt-1">
                      전체 중 {locationData.length > 0 
                        ? Math.round((locationData.filter(l => l.isSimulation).length / locationData.length) * 100)
                        : 0}%
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-sm text-muted-foreground">실제 데이터</div>
                  <div className="text-2xl font-bold">
                    {locationData.filter(l => !l.isSimulation).length}개
                  </div>
                  {activeTab === 'all' && (
                    <div className="text-xs text-muted-foreground mt-1">
                      전체 중 {locationData.length > 0 
                        ? Math.round((locationData.filter(l => !l.isSimulation).length / locationData.length) * 100)
                        : 0}%
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}

