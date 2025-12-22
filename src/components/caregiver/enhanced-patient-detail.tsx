'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Edit, Phone, User, Calendar, FileText, MapPin, Activity, TrendingUp, Radio, Database, Wifi, Play, Pause, StopCircle } from 'lucide-react';
import { MapView } from '@/components/dashboard/map-view';
import { ActivityLogForm } from './activity-log-form';
import { ActivityPatternVisualization } from './activity-pattern-visualization';
import { useLocationHistory } from '@/hooks/use-location';
import { useLatestLocation } from '@/hooks/use-location';
import { useLocationStream } from '@/hooks/use-location-stream';
import { useAuthStore } from '@/store/auth-store';
import { useToast } from '@/hooks/use-toast';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import { LoadingState } from '@/components/common/loading-state';
import { ProcessingStatusSteps, type ProcessingStep } from '@/components/tracking/processing-status-steps';
import { ProcessingHistory, type ProcessingHistoryItem } from '@/components/tracking/processing-history';
import { ProcessingStatistics, type ProcessingStatistics as ProcessingStatisticsType } from '@/components/tracking/processing-statistics';
import type { Patient, Device, LocationLog } from '@/lib/location/types';
import type { ActivityLog, CreateActivityLogRequest } from '@/lib/activity/types';

interface EnhancedPatientDetailProps {
  patient: Patient | null;
  onEdit: () => void;
  activityLogs?: ActivityLog[];
  onCreateActivityLog?: (request: CreateActivityLogRequest) => Promise<void>;
}

export function EnhancedPatientDetail({
  patient,
  onEdit,
  activityLogs = [],
  onCreateActivityLog,
}: EnhancedPatientDetailProps) {
  const { toast } = useToast();
  const [isActivityFormOpen, setIsActivityFormOpen] = useState(false);
  const [locationMode, setLocationMode] = useState<'realtime' | 'save'>('save');
  const { token } = useAuthStore();

  // 디바이스 관리
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');

  // 수집 제어 상태
  const [isCollecting, setIsCollecting] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [collectionStartTime, setCollectionStartTime] = useState<Date | null>(null);
  const [collectionDuration, setCollectionDuration] = useState<number>(0);
  const [refreshInterval, setRefreshInterval] = useState<number>(10);
  const intervalRef = useRef<number | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // 위치 데이터 상태
  const [allLocationData, setAllLocationData] = useState<LocationLog[]>([]);
  const [locationData, setLocationData] = useState<LocationLog[]>([]);
  const [latestLocation, setLatestLocation] = useState<LocationLog | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 처리 상태 관리
  const [processingSteps, setProcessingSteps] = useState<ProcessingStep[]>([]);
  const [processingHistory, setProcessingHistory] = useState<ProcessingHistoryItem[]>([]);
  const [processingStats, setProcessingStats] = useState<ProcessingStatisticsType>({
    total: 0,
    success: 0,
    failed: 0,
  });

  const defaultProcessingSteps: ProcessingStep[] = [
    { step: 'receive', label: '1. 수신', status: 'pending' },
    { step: 'parse', label: '2. 파싱', status: 'pending' },
    { step: 'device_lookup', label: '3. 디바이스 조회', status: 'pending' },
    { step: 'broadcast', label: '4. 이벤트 브로드캐스트', status: 'pending' },
    { step: 'save_mode_check', label: '5. 저장 모드 확인', status: 'pending' },
    { step: 'db_save', label: '6. DB 저장', status: 'pending' },
    { step: 'device_update', label: '7. 디바이스 업데이트', status: 'pending' },
  ];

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
  const { data: savedLatestLocation } = useLatestLocation(
    locationMode === 'save' ? patient?.id || null : null
  );
  const { data: savedLocationHistory } = useLocationHistory(
    locationMode === 'save' ? patient?.id || null : null,
    50
  );

  // 환자에 연결된 디바이스 조회
  useEffect(() => {
    if (patient?.id && token) {
      fetch(`/api/devices?patientId=${patient.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: 'no-store',
      })
        .then(res => {
          if (!res.ok) {
            throw new Error('디바이스 조회 실패');
          }
          return res.json();
        })
        .then(data => {
          const devices = data.devices || [];
          setDevices(devices);
          // 첫 번째 디바이스를 기본 선택
          if (devices.length > 0 && !selectedDeviceId) {
            setSelectedDeviceId(devices[0].deviceId);
          }
        })
        .catch(err => {
          console.error('디바이스 조회 실패:', err);
          toast({
            title: '디바이스 조회 실패',
            description: '환자에 연결된 디바이스를 불러올 수 없습니다.',
            variant: 'destructive',
          });
        });
    }
  }, [patient?.id, token]);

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
        const errorData = await response.json().catch(() => ({}));
        console.error('저장 모드 변경 실패:', errorData.error || 'Unknown error');
      }
    } catch (error) {
      console.error('저장 모드 변경 오류:', error);
    }
  };

  // 위치 데이터 조회 함수
  const fetchLocationData = async (startTime?: Date) => {
    if (!selectedDeviceId) return;

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        limit: '1000',
        dataSource: 'all',
        includeSimulation: 'true',
      });

      if (startTime) {
        params.append('startTime', startTime.toISOString());
        if (collectionDuration > 0) {
          const endTime = new Date(startTime.getTime() + collectionDuration * 1000);
          params.append('endTime', endTime.toISOString());
        }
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

  // 위치 데이터 처리 함수
  const processLocationData = (locations: any[]): LocationLog[] => {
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

    processedLocations.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );

    return processedLocations;
  };

  // 데이터 필터링 함수
  const filterLocationData = (locations: LocationLog[]) => {
    if (!collectionStartTime) {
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

    let filtered = locations.filter(loc => 
      new Date(loc.timestamp) >= collectionStartTime
    );

    if (collectionDuration > 0) {
      const endTime = new Date(collectionStartTime.getTime() + collectionDuration * 1000);
      filtered = filtered.filter(loc => 
        new Date(loc.timestamp) <= endTime
      );
    }

    setLocationData(filtered);

    if (filtered.length > 0) {
      const sorted = [...filtered].sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      setLatestLocation(sorted[0]);
    } else {
      setLatestLocation(null);
    }
  };

  // 수집 시작 함수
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

    // 주기적 데이터 조회
    if (refreshInterval > 0) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      intervalRef.current = window.setInterval(() => {
        if (!isPaused && isCollecting) {
          fetchLocationData(startTime);
          setCollectionDuration(prev => prev + refreshInterval);
        }
      }, refreshInterval * 1000);
    }
  };

  // 수집 일시 중지
  const pauseCollection = () => {
    setIsPaused(true);
  };

  // 수집 재개
  const resumeCollection = () => {
    setIsPaused(false);
  };

  // 수집 중지
  const stopCollection = () => {
    setIsCollecting(false);
    setIsPaused(false);
    setCollectionStartTime(null);
    setCollectionDuration(0);
    setLocationData([]);
    setAllLocationData([]);
    setLatestLocation(null);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  };

  // 처리 데이터 업데이트 함수
  const updateProcessingData = (data: any) => {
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
    } else if (data.history && data.history.length > 0) {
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

    if (data.history) {
      setProcessingHistory(data.history);
    }

    if (data.statistics) {
      setProcessingStats({
        ...data.statistics,
        lastProcessed: data.statistics.lastProcessed 
          ? new Date(data.statistics.lastProcessed) 
          : undefined,
      });
    }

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
        batteryLevel: 0,
        isSimulation: false,
      };

      setLatestLocation(latestLoc);
      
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

  // SSE 처리 이력 스트림 연결
  useEffect(() => {
    if (!selectedDeviceId || !isCollecting) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }

    const streamUrl = `/api/location/processing-history/stream/${selectedDeviceId}`;
    const eventSource = new EventSource(streamUrl);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'initial' || data.type === 'update') {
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

    eventSourceRef.current = eventSource;

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [selectedDeviceId, isCollecting]);

  // 수집 시작 시간 변경 시 데이터 필터링
  useEffect(() => {
    if (allLocationData.length > 0) {
      filterLocationData(allLocationData);
    }
  }, [collectionStartTime, collectionDuration]);

  // 컴포넌트 언마운트 시 정리
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  // 표시할 데이터 선택 (기존 모드와 수집 모드 통합)
  const displayLocations = isCollecting && collectionStartTime
    ? locationData
    : locationMode === 'realtime' 
      ? realtimeLocations 
      : savedLocationHistory || [];
  
  const displayLatestLocation = isCollecting && collectionStartTime
    ? latestLocation
    : locationMode === 'realtime'
      ? realtimeLatestLocation
      : savedLatestLocation || latestLocation;

  if (!patient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <User className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">환자를 선택해주세요</p>
        </CardContent>
      </Card>
    );
  }

  const handleActivityLogSubmit = async (data: any) => {
    if (!onCreateActivityLog) return;
    
    const request: CreateActivityLogRequest = {
      patientId: patient.id,
      userId: patient.userId,
      activityType: data.activityType,
      description: data.description,
      location: (savedLatestLocation || latestLocation)
        ? { 
            latitude: (savedLatestLocation || latestLocation)!.latitude, 
            longitude: (savedLatestLocation || latestLocation)!.longitude 
          }
        : undefined,
      duration: data.duration,
      timestamp: data.timestamp || new Date(),
      mood: data.mood,
      notes: data.notes,
    };

    await onCreateActivityLog(request);
  };

  return (
    <div className="space-y-6">
      {/* 기본 정보 카드 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                <AvatarFallback className="text-lg">
                  {patient.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-2xl">{patient.name}</CardTitle>
                <CardDescription>
                  등록일: {format(new Date(patient.createdAt), 'yyyy년 MM월 dd일', { locale: ko })}
                </CardDescription>
              </div>
            </div>
            <Button onClick={onEdit} variant="outline" size="sm">
              <Edit className="h-4 w-4 mr-2" />
              수정
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {patient.age && (
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">나이</p>
                  <p className="text-sm text-muted-foreground">{patient.age}세</p>
                </div>
              </div>
            )}

            {patient.gender && (
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">성별</p>
                  <p className="text-sm text-muted-foreground">
                    {patient.gender === 'male'
                      ? '남성'
                      : patient.gender === 'female'
                      ? '여성'
                      : '기타'}
                  </p>
                </div>
              </div>
            )}

            {patient.diagnosis && (
              <div className="flex items-center gap-2 md:col-span-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">진단명</p>
                  <Badge variant="secondary">{patient.diagnosis}</Badge>
                </div>
              </div>
            )}
          </div>

          {patient.emergencyContact && (
            <div className="border-t pt-4">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium">비상 연락처</p>
                  <p className="text-sm text-muted-foreground">
                    {patient.emergencyContact}
                    {patient.emergencyPhone && ` (${patient.emergencyPhone})`}
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 상세 정보 탭 */}
      <Tabs defaultValue="movement" className="space-y-4">
        <TabsList>
          <TabsTrigger value="movement">
            <MapPin className="h-4 w-4 mr-2" />
            이동 내역
          </TabsTrigger>
          <TabsTrigger value="activity">
            <Activity className="h-4 w-4 mr-2" />
            행동 패턴
          </TabsTrigger>
        </TabsList>

        <TabsContent value="movement" className="space-y-4">
          {/* 디바이스 선택 */}
          {devices.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>디바이스 선택</CardTitle>
                <CardDescription>위치 데이터를 수집할 디바이스를 선택하세요</CardDescription>
              </CardHeader>
              <CardContent>
                <Select 
                  value={selectedDeviceId} 
                  onValueChange={setSelectedDeviceId}
                  disabled={isCollecting}
                >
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

          {/* 수집 제어 */}
          {selectedDeviceId && (
            <Card>
              <CardHeader>
                <CardTitle>위치 데이터 수집</CardTitle>
                <CardDescription>
                  {isCollecting 
                    ? `수집 중... (${Math.floor(collectionDuration / 60)}분 ${collectionDuration % 60}초 경과)`
                    : '위치 데이터 수집을 시작하세요'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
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

                {collectionStartTime && (
                  <p className="text-sm text-muted-foreground">
                    수집 시작: {collectionStartTime.toLocaleString('ko-KR')}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          {/* 위치 데이터 처리 상태 - 숨김 */}
          {/* {selectedDeviceId && isCollecting && (
            <div className="grid gap-6 md:grid-cols-2">
              <ProcessingStatusSteps
                steps={processingSteps.length > 0 ? processingSteps : defaultProcessingSteps}
              />
              <ProcessingStatistics stats={processingStats} />
            </div>
          )} */}

          {/* 최근 처리 이력 - 숨김 */}
          {/* {selectedDeviceId && isCollecting && processingHistory.length > 0 && (
            <ProcessingHistory history={processingHistory} maxItems={10} />
          )} */}

          {/* 이동 경로 지도 */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>이동 경로 지도</CardTitle>
                  <CardDescription>
                    {isCollecting && collectionStartTime
                      ? `수집 시작 이후의 위치 데이터를 표시합니다 (${locationData.length}개)`
                      : locationMode === 'realtime' 
                        ? '실시간 위치 데이터를 표시합니다 (DB 저장 안 함)'
                        : '저장된 위치 데이터를 표시합니다'}
                  </CardDescription>
                </div>
                {!isCollecting && (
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
                )}
              </div>
            </CardHeader>
            <CardContent>
              {!selectedDeviceId ? (
                <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                  <div className="text-center">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>디바이스를 선택해주세요</p>
                  </div>
                </div>
              ) : isCollecting && !collectionStartTime ? (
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
              ) : isCollecting && collectionStartTime && locationData.length === 0 ? (
                <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                  <div className="text-center">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>수집 시작 이후의 위치 데이터가 없습니다</p>
                    <p className="text-sm mt-2">
                      수집 시작 시간: {collectionStartTime.toLocaleString('ko-KR')}
                    </p>
                  </div>
                </div>
              ) : displayLatestLocation && displayLocations.length > 0 ? (
                <div className="h-[600px] rounded-lg overflow-hidden">
                  <MapView
                    location={displayLatestLocation}
                    locations={displayLocations}
                    height="100%"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                  <div className="text-center">
                    <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>이동 경로 데이터가 없습니다</p>
                    {locationMode === 'realtime' && (
                      <p className="text-sm mt-2">실시간 위치 데이터를 기다리는 중입니다</p>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 최근 이동 내역 테이블 - 숨김 */}
          {/* <Card>
            <CardHeader>
              <CardTitle>최근 이동 내역</CardTitle>
              <CardDescription>최근 50개의 위치 업데이트 기록</CardDescription>
            </CardHeader>
            <CardContent>
              {savedLocationHistory && savedLocationHistory.length > 0 ? (
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>시간</TableHead>
                        <TableHead>위치</TableHead>
                        <TableHead>정확도</TableHead>
                        <TableHead>배터리</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {savedLocationHistory.slice(0, 20).map((loc) => (
                        <TableRow key={loc.id}>
                          <TableCell className="font-mono text-xs">
                            {format(new Date(loc.timestamp), 'yyyy-MM-dd HH:mm:ss', { locale: ko })}
                          </TableCell>
                          <TableCell className="font-mono text-xs">
                            {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                          </TableCell>
                          <TableCell>
                            {loc.accuracy ? `${loc.accuracy.toFixed(0)}m` : '-'}
                          </TableCell>
                          <TableCell>
                            {loc.batteryLevel !== undefined ? `${loc.batteryLevel}%` : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  이동 내역이 없습니다
                </div>
              )}
            </CardContent>
          </Card> */}
        </TabsContent>

        <TabsContent value="activity" className="space-y-4">
          {/* 행동 패턴 시각화 */}
          {activityLogs.length > 0 ? (
            <ActivityPatternVisualization
              patientId={patient.id}
              activityLogs={activityLogs}
            />
          ) : (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>활동 로그가 없습니다</p>
                  <p className="text-sm mt-2">활동 로그를 입력하여 행동 패턴을 분석하세요</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 활동 로그 입력 버튼 */}
          {onCreateActivityLog && (
            <Card>
              <CardContent className="pt-6">
                <Button
                  onClick={() => setIsActivityFormOpen(true)}
                  className="w-full"
                  variant="outline"
                >
                  <Activity className="h-4 w-4 mr-2" />
                  활동 로그 추가
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* 활동 로그 입력 폼 */}
      {onCreateActivityLog && (
        <ActivityLogForm
          patientId={patient.id}
          open={isActivityFormOpen}
          onOpenChange={setIsActivityFormOpen}
          onSubmit={handleActivityLogSubmit}
          initialLocation={
            latestLocation
              ? { latitude: latestLocation.latitude, longitude: latestLocation.longitude }
              : undefined
          }
        />
      )}
    </div>
  );
}

