'use client';

import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth-store';
import { usePatients } from '@/hooks/use-patients';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Radio,
  Battery,
  Signal,
  MapPin,
  Clock,
  RefreshCw,
  Send,
  Code,
  Copy,
  Trash2,
} from 'lucide-react';
import type { Device } from '@/lib/location/types';

interface CheckResult {
  id: string;
  label: string;
  status: 'success' | 'error' | 'warning' | 'pending';
  message: string;
  details?: string;
}

async function fetchDevices(patientId: string, token: string): Promise<Device[]> {
  const response = await fetch(`/api/devices?patientId=${patientId}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    throw new Error('기기 목록을 가져올 수 없습니다.');
  }

  const data = await response.json();
  return data.devices || [];
}

async function deleteDevice(deviceId: string, token: string): Promise<void> {
  const response = await fetch(`/api/devices/${deviceId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || '기기 삭제에 실패했습니다.');
  }
}

async function testLocationReceive(deviceId: string): Promise<boolean> {
  try {
    const response = await fetch('/api/location/receive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        deviceId,
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          accuracy: 10.0,
          timestamp: new Date().toISOString(),
        },
        batteryLevel: 85,
        signalStrength: -65,
      }),
    });

    return response.ok;
  } catch (error) {
    return false;
  }
}

export default function DeviceCheckPage() {
  const { token, user, isAuthenticated } = useAuthStore();
  const { toast } = useToast();
  const { data: patients, isLoading: patientsLoading } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [manualDeviceId, setManualDeviceId] = useState<string>('');
  const [checkResults, setCheckResults] = useState<CheckResult[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheckTime, setLastCheckTime] = useState<Date | null>(null);
  const [mounted, setMounted] = useState(false);

  const { data: devices, isLoading: devicesLoading, refetch: refetchDevices } = useQuery({
    queryKey: ['devices', selectedPatientId],
    queryFn: () => {
      if (!selectedPatientId || !token) throw new Error('환자와 토큰이 필요합니다.');
      return fetchDevices(selectedPatientId, token);
    },
    enabled: !!selectedPatientId && !!token,
  });

  // 사전 조건 확인
  const checkPrerequisites = (): CheckResult[] => {
    const results: CheckResult[] = [];

    // 1. 로그인 상태 확인
    results.push({
      id: 'auth',
      label: '로그인 상태',
      status: isAuthenticated ? 'success' : 'error',
      message: isAuthenticated ? '로그인되어 있습니다' : '로그인이 필요합니다',
      details: isAuthenticated ? `사용자: ${user?.email}` : '로그인 페이지로 이동하세요',
    });

    // 2. 사용자 역할 확인
    results.push({
      id: 'role',
      label: '사용자 역할',
      status: user?.role === 'caregiver' ? 'success' : 'warning',
      message:
        user?.role === 'caregiver'
          ? '보호자 권한이 있습니다'
          : '보호자 권한이 필요할 수 있습니다',
      details: `현재 역할: ${user?.role}`,
    });

    // 3. 환자 등록 확인
    const hasPatients = patients && patients.length > 0;
    results.push({
      id: 'patients',
      label: '환자 등록',
      status: hasPatients ? 'success' : 'error',
      message: hasPatients ? `${patients.length}명의 환자가 등록되어 있습니다` : '환자가 등록되지 않았습니다',
      details: hasPatients
        ? `등록된 환자: ${patients.map((p) => p.name).join(', ')}`
        : '보호자 관리 페이지에서 환자를 등록하세요',
    });

    return results;
  };

  // 기기 등록 상태 확인
  const checkDeviceRegistration = (): CheckResult[] => {
    const results: CheckResult[] = [];

    if (!selectedPatientId) {
      results.push({
        id: 'device-selection',
        label: '환자 선택',
        status: 'warning',
        message: '환자를 선택하세요',
        details: '기기 확인을 위해 환자를 선택해야 합니다',
      });
      return results;
    }

    if (devicesLoading) {
      results.push({
        id: 'device-loading',
        label: '기기 목록 로딩',
        status: 'pending',
        message: '기기 목록을 불러오는 중...',
      });
      return results;
    }

    const hasDevices = devices && devices.length > 0;
    results.push({
      id: 'device-registered',
      label: '기기 등록 상태',
      status: hasDevices ? 'success' : 'error',
      message: hasDevices ? `${devices.length}개의 기기가 등록되어 있습니다` : '등록된 기기가 없습니다',
      details: hasDevices
        ? `등록된 기기: ${devices.map((d) => `${d.deviceId} (${d.deviceType})`).join(', ')}`
        : '설정 페이지에서 기기를 등록하세요 (갤럭시 스마트 태그2: BLE, 갤럭시 워치: GPS)',
    });

    // 선택된 기기 확인
    if (selectedDeviceId) {
      const selectedDevice = devices?.find((d) => d.deviceId === selectedDeviceId);
      if (selectedDevice) {
        const deviceTypeInfo = 
          selectedDevice.deviceType === 'BLE' 
            ? '갤럭시 스마트 태그2 (UWB 지원)'
            : selectedDevice.deviceType === 'GPS'
            ? '갤럭시 워치 (GPS 기반)'
            : selectedDevice.deviceType;
        
        results.push({
          id: 'device-selected',
          label: '선택된 기기',
          status: 'success',
          message: `기기 ID: ${selectedDevice.deviceId}`,
          details: `타입: ${deviceTypeInfo}, 배터리: ${selectedDevice.batteryLevel}%`,
        });
      } else {
        results.push({
          id: 'device-selected',
          label: '선택된 기기',
          status: 'error',
          message: '선택한 기기를 찾을 수 없습니다',
        });
      }
    }

    return results;
  };

  // 기기 상태 확인
  const checkDeviceStatus = async (): Promise<CheckResult[]> => {
    const results: CheckResult[] = [];
    const deviceId = selectedDeviceId || manualDeviceId;

    if (!deviceId) {
      results.push({
        id: 'device-id',
        label: '기기 ID',
        status: 'warning',
        message: '기기 ID를 입력하거나 선택하세요',
      });
      return results;
    }

    // 배터리 상태 확인
    const device = devices?.find((d) => d.deviceId === deviceId);
    if (device) {
      const batteryStatus =
        device.batteryLevel > 80
          ? 'success'
          : device.batteryLevel > 20
            ? 'warning'
            : 'error';
      results.push({
        id: 'battery',
        label: '배터리 상태',
        status: batteryStatus,
        message: `배터리 레벨: ${device.batteryLevel}%`,
        details:
          device.batteryLevel > 80
            ? '배터리 상태 양호'
            : device.batteryLevel > 20
              ? '배터리 교체를 고려하세요'
              : '배터리 교체가 필요합니다',
      });

      // 마지막 연결 시간 확인
      const lastSeen = new Date(device.lastSeen);
      const minutesSinceLastSeen = Math.floor((Date.now() - lastSeen.getTime()) / 1000 / 60);
      const connectionStatus = minutesSinceLastSeen < 5 ? 'success' : minutesSinceLastSeen < 30 ? 'warning' : 'error';
      results.push({
        id: 'connection',
        label: '연결 상태',
        status: connectionStatus,
        message: `마지막 연결: ${minutesSinceLastSeen}분 전`,
        details:
          minutesSinceLastSeen < 5
            ? '정상 연결 상태'
            : minutesSinceLastSeen < 30
              ? '연결이 불안정할 수 있습니다'
              : '연결이 끊어진 상태입니다',
      });
    } else {
      results.push({
        id: 'device-exists',
        label: '기기 존재 확인',
        status: 'error',
        message: '등록되지 않은 기기입니다',
        details: '기기를 먼저 등록하세요',
      });
    }

    return results;
  };

  // 위치 데이터 수신 테스트
  const checkLocationReceive = async (): Promise<CheckResult[]> => {
    const results: CheckResult[] = [];
    const deviceId = selectedDeviceId || manualDeviceId;

    if (!deviceId) {
      results.push({
        id: 'location-test',
        label: '위치 데이터 수신 테스트',
        status: 'warning',
        message: '기기 ID가 필요합니다',
      });
      return results;
    }

    try {
      const response = await fetch('/api/location/receive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          deviceId,
          location: {
            latitude: 37.5665,
            longitude: 126.9780,
            accuracy: 10.0,
            timestamp: new Date().toISOString(),
          },
          batteryLevel: 85,
          signalStrength: -65,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        results.push({
          id: 'location-test',
          label: '위치 데이터 수신 테스트',
          status: 'success',
          message: '위치 데이터 수신 및 저장 성공',
          details: `위치 로그 ID: ${data.locationLog?.id || 'N/A'}, 타임스탬프: ${data.locationLog?.timestamp || 'N/A'}`,
        });

        // 기기 상태 업데이트 확인
        if (selectedPatientId && token) {
          await refetchDevices();
          const updatedDevice = devices?.find((d) => d.deviceId === deviceId);
          if (updatedDevice) {
            const lastSeen = new Date(updatedDevice.lastSeen);
            const minutesSinceUpdate = Math.floor((Date.now() - lastSeen.getTime()) / 1000 / 60);
            
            results.push({
              id: 'device-update',
              label: '기기 상태 업데이트',
              status: minutesSinceUpdate < 1 ? 'success' : 'warning',
              message: `기기 정보가 업데이트되었습니다`,
              details: `마지막 업데이트: ${minutesSinceUpdate < 1 ? '방금 전' : `${minutesSinceUpdate}분 전`}, 배터리: ${updatedDevice.batteryLevel}%`,
            });
          }
        }
      } else {
        results.push({
          id: 'location-test',
          label: '위치 데이터 수신 테스트',
          status: 'error',
          message: '위치 데이터 수신 실패',
          details: data.error || '기기가 등록되어 있는지 확인하세요',
        });
      }
    } catch (error) {
      results.push({
        id: 'location-test',
        label: '위치 데이터 수신 테스트',
        status: 'error',
        message: '테스트 중 오류가 발생했습니다',
        details: error instanceof Error ? error.message : '알 수 없는 오류',
      });
    }

    return results;
  };

  // 전체 체크 실행
  const runFullCheck = async () => {
    setIsChecking(true);
    setCheckResults([]);

    try {
      const allResults: CheckResult[] = [];

      // 사전 조건 확인
      allResults.push(...checkPrerequisites());

      // 기기 등록 상태 확인
      allResults.push(...checkDeviceRegistration());

      // 기기 상태 확인
      const deviceStatusResults = await checkDeviceStatus();
      allResults.push(...deviceStatusResults);

      // 위치 데이터 수신 테스트
      const locationTestResults = await checkLocationReceive();
      allResults.push(...locationTestResults);

      setCheckResults(allResults);
      setLastCheckTime(new Date());

      // 기기 목록 새로고침
      if (selectedPatientId) {
        await refetchDevices();
      }

      toast({
        title: '체크 완료',
        description: `${allResults.length}개의 항목을 확인했습니다`,
      });
    } catch (error) {
      toast({
        title: '체크 실패',
        description: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다',
        variant: 'destructive',
      });
    } finally {
      setIsChecking(false);
    }
  };

  // Hydration 오류 방지
  useEffect(() => {
    setMounted(true);
  }, []);

  // 선택된 환자 변경 시 기기 목록 새로고침
  useEffect(() => {
    if (selectedPatientId) {
      refetchDevices();
      setSelectedDeviceId('');
    }
  }, [selectedPatientId, refetchDevices]);

  const getStatusIcon = (status: CheckResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case 'pending':
        return <Loader2 className="h-5 w-5 text-gray-500 animate-spin" />;
    }
  };

  const getStatusBadge = (status: CheckResult['status']) => {
    switch (status) {
      case 'success':
        return <Badge className="bg-green-500">통과</Badge>;
      case 'error':
        return <Badge variant="destructive">실패</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-500">경고</Badge>;
      case 'pending':
        return <Badge variant="outline">확인 중</Badge>;
    }
  };

  const successCount = checkResults.filter((r) => r.status === 'success').length;
  const errorCount = checkResults.filter((r) => r.status === 'error').length;
  const warningCount = checkResults.filter((r) => r.status === 'warning').length;

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <div className="container p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">디바이스 체크</h1>
            <p className="text-muted-foreground">
              삼성 위치 추적 기기 (갤럭시 스마트 태그2, 갤럭시 워치) 등록 및 연결 상태를 확인하세요
            </p>
          </div>
          <Button onClick={runFullCheck} disabled={isChecking} size="lg">
            {isChecking ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                확인 중...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4 mr-2" />
                전체 확인
              </>
            )}
          </Button>
        </div>

        {/* 설정 및 API 테스트 섹션 */}
        <Card>
          <CardHeader>
            <CardTitle>설정 및 API 테스트</CardTitle>
            <CardDescription>확인할 환자와 기기를 선택하고 API를 테스트하세요</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="settings" className="space-y-4">
              <TabsList>
                <TabsTrigger value="settings">설정</TabsTrigger>
                <TabsTrigger value="api-register">기기 등록 API</TabsTrigger>
                <TabsTrigger value="api-location">위치 수신 API</TabsTrigger>
                <TabsTrigger value="api-list">기기 목록 API</TabsTrigger>
              </TabsList>

              {/* 설정 탭 */}
              <TabsContent value="settings" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="patient">환자 선택</Label>
                  <Select
                    value={selectedPatientId}
                    onValueChange={setSelectedPatientId}
                    disabled={patientsLoading}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="환자를 선택하세요" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients?.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedPatientId && (
                  <div className="space-y-2">
                    <Label htmlFor="device">기기 선택 (선택사항)</Label>
                    <Select
                      value={selectedDeviceId}
                      onValueChange={setSelectedDeviceId}
                      disabled={devicesLoading}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="기기를 선택하거나 직접 입력하세요" />
                      </SelectTrigger>
                      <SelectContent>
                        {devices?.map((device) => (
                          <SelectItem key={device.id} value={device.deviceId}>
                            {device.deviceId} ({device.deviceType}, 배터리: {device.batteryLevel}%)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="manualDeviceId">또는 기기 ID 직접 입력</Label>
                  <Input
                    id="manualDeviceId"
                    value={manualDeviceId}
                    onChange={(e) => setManualDeviceId(e.target.value)}
                    placeholder="galaxy-smarttag2-001 또는 galaxy-watch-001"
                  />
                  <p className="text-xs text-muted-foreground">
                    갤럭시 스마트 태그2: galaxy-smarttag2-xxx | 갤럭시 워치: galaxy-watch-xxx
                  </p>
                </div>
              </TabsContent>

              {/* 기기 등록 API 테스트 */}
              <TabsContent value="api-register" className="space-y-4">
                <DeviceRegisterTest
                  patients={patients || []}
                  token={token || ''}
                  onSuccess={() => {
                    if (selectedPatientId) {
                      refetchDevices();
                    }
                  }}
                />
              </TabsContent>

              {/* 위치 데이터 수신 API 테스트 */}
              <TabsContent value="api-location" className="space-y-4">
                <LocationReceiveTest
                  deviceId={selectedDeviceId || manualDeviceId}
                  onDeviceIdChange={setManualDeviceId}
                />
              </TabsContent>

              {/* 기기 목록 조회 API 테스트 */}
              <TabsContent value="api-list" className="space-y-4">
                <DeviceListTest
                  patients={patients || []}
                  token={token || ''}
                  selectedPatientId={selectedPatientId}
                  onPatientSelect={setSelectedPatientId}
                />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* 체크 결과 요약 */}
        {checkResults.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>체크 결과 요약</CardTitle>
                {lastCheckTime && mounted && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {lastCheckTime.toLocaleTimeString()}
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-medium">통과: {successCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <span className="font-medium">실패: {errorCount}</span>
                </div>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                  <span className="font-medium">경고: {warningCount}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 체크 결과 상세 */}
        {checkResults.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>체크 결과 상세</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {checkResults.map((result) => (
                  <div
                    key={result.id}
                    className="flex items-start gap-4 p-4 border rounded-lg"
                  >
                    <div className="mt-0.5">{getStatusIcon(result.status)}</div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">{result.label}</h4>
                          {getStatusBadge(result.status)}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground">{result.message}</p>
                      {result.details && (
                        <p className="text-xs text-muted-foreground">{result.details}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 등록된 기기 목록 */}
        {selectedPatientId && devices && devices.length > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>등록된 기기 목록</CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    refetchDevices();
                    toast({
                      title: '새로고침 완료',
                      description: '기기 목록을 업데이트했습니다.',
                    });
                  }}
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  새로고침
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {devices.map((device) => {
                  const deviceTypeInfo = 
                    device.deviceType === 'BLE' 
                      ? '갤럭시 스마트 태그2'
                      : device.deviceType === 'GPS'
                      ? '갤럭시 워치'
                      : device.deviceType;
                  
                  const lastSeen = new Date(device.lastSeen);
                  const minutesSinceLastSeen = Math.floor((Date.now() - lastSeen.getTime()) / 1000 / 60);
                  const isRecent = minutesSinceLastSeen < 5;

                  return (
                    <div
                      key={device.id}
                      className={`flex items-center justify-between p-4 border rounded-lg ${
                        isRecent ? 'bg-green-50 border-green-200' : ''
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                          <Radio className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{device.deviceId}</p>
                            <Badge variant="outline" className="text-xs">
                              {deviceTypeInfo}
                            </Badge>
                            {isRecent && (
                              <Badge className="bg-green-500 text-xs">활성</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-4 mt-1">
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Battery className="h-3 w-3" />
                              <span>{device.batteryLevel}%</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Signal className="h-3 w-3" />
                              <span>{device.deviceType}</span>
                            </div>
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              <span>
                                {mounted
                                  ? new Date(device.lastSeen).toLocaleString('ko-KR', {
                                      month: 'short',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })
                                  : new Date(device.lastSeen).toISOString().slice(0, 16).replace('T', ' ')}
                                {minutesSinceLastSeen < 60 && (
                                  <span className="ml-1 text-xs">({minutesSinceLastSeen}분 전)</span>
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={async () => {
                            setSelectedDeviceId(device.deviceId);
                            setManualDeviceId(device.deviceId);
                            
                            // 브라우저의 현재 위치 가져오기
                            let currentLocation: { latitude: number; longitude: number; accuracy: number } | null = null;
                            
                            try {
                              if (navigator.geolocation) {
                                const position = await new Promise<GeolocationPosition>((resolve, reject) => {
                                  navigator.geolocation.getCurrentPosition(
                                    resolve,
                                    reject,
                                    {
                                      enableHighAccuracy: device.deviceType === 'GPS',
                                      timeout: 10000,
                                      maximumAge: 0,
                                    }
                                  );
                                });
                                
                                // 정확도 값 검증 및 제한 (최대 1000m)
                                let accuracy = position.coords.accuracy || (device.deviceType === 'GPS' ? 5.0 : 10.0);
                                if (accuracy > 1000) {
                                  console.warn('[Device Check] 정확도 값이 1000m를 초과하여 기본값 사용:', accuracy);
                                  accuracy = device.deviceType === 'GPS' ? 5.0 : 10.0;
                                }
                                
                                currentLocation = {
                                  latitude: position.coords.latitude,
                                  longitude: position.coords.longitude,
                                  accuracy: accuracy,
                                };
                                
                                console.log('[Device Check] 브라우저 위치 가져오기 성공:', currentLocation);
                              } else {
                                throw new Error('브라우저가 위치 정보를 지원하지 않습니다.');
                              }
                            } catch (geoError) {
                              console.warn('[Device Check] 브라우저 위치 가져오기 실패, 기본값 사용:', geoError);
                              toast({
                                title: '위치 정보 가져오기 실패',
                                description: '브라우저의 현재 위치를 가져올 수 없습니다. 테스트용 기본 위치를 사용합니다.',
                                variant: 'destructive',
                              });
                              // 기본값 사용 (서울시청)
                              currentLocation = {
                                latitude: 37.5665,
                                longitude: 126.9780,
                                accuracy: device.deviceType === 'GPS' ? 5.0 : 10.0,
                              };
                            }
                            
                            // 위치 데이터 수신 테스트 실행
                            try {
                              const requestData = {
                                deviceId: device.deviceId,
                                location: {
                                  latitude: currentLocation.latitude,
                                  longitude: currentLocation.longitude,
                                  accuracy: currentLocation.accuracy,
                                  timestamp: new Date().toISOString(),
                                },
                                batteryLevel: device.batteryLevel,
                                signalStrength: -65,
                              };

                              console.log('[Device Check] 위치 데이터 전송:', {
                                deviceId: requestData.deviceId,
                                location: requestData.location,
                                batteryLevel: requestData.batteryLevel,
                                currentDeviceBattery: device.batteryLevel,
                              });

                              const response = await fetch('/api/location/receive', {
                                method: 'POST',
                                headers: {
                                  'Content-Type': 'application/json',
                                },
                                body: JSON.stringify(requestData),
                              });

                              const data = await response.json();
                              
                              console.log('[Device Check] 위치 데이터 전송 응답:', {
                                status: response.status,
                                success: data.success,
                                locationLog: data.locationLog,
                              });
                              
                              if (response.ok) {
                                const sentLocation = requestData.location;
                                const receivedLocation = data.locationLog;
                                
                                // 전송한 데이터와 받은 데이터 비교
                                const locationMatch = 
                                  sentLocation.latitude === receivedLocation?.latitude &&
                                  sentLocation.longitude === receivedLocation?.longitude;
                                const batteryMatch = 
                                  requestData.batteryLevel === receivedLocation?.batteryLevel;

                                console.log('[Device Check] 데이터 일치 확인:', {
                                  locationMatch,
                                  batteryMatch,
                                  sent: {
                                    lat: sentLocation.latitude,
                                    lng: sentLocation.longitude,
                                    battery: requestData.batteryLevel,
                                  },
                                  received: {
                                    lat: receivedLocation?.latitude,
                                    lng: receivedLocation?.longitude,
                                    battery: receivedLocation?.batteryLevel,
                                  },
                                });

                                toast({
                                  title: '위치 데이터 전송 성공',
                                  description: `기기 상태가 업데이트되었습니다.${!locationMatch || !batteryMatch ? ' (데이터 불일치 확인 필요)' : ''}`,
                                });
                                await refetchDevices();
                              } else {
                                console.error('[Device Check] 위치 데이터 전송 실패:', data);
                                toast({
                                  title: '위치 데이터 전송 실패',
                                  description: data.error || '오류가 발생했습니다.',
                                  variant: 'destructive',
                                });
                              }
                            } catch (error) {
                              console.error('[Device Check] 위치 데이터 전송 예외:', error);
                              toast({
                                title: '테스트 실패',
                                description: error instanceof Error ? error.message : '알 수 없는 오류',
                                variant: 'destructive',
                              });
                            }
                          }}
                        >
                          <MapPin className="h-4 w-4 mr-1" />
                          위치 테스트
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedDeviceId(device.deviceId);
                            setManualDeviceId(device.deviceId);
                          }}
                        >
                          선택
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={async () => {
                            if (!token) {
                              toast({
                                title: '인증 필요',
                                description: '로그인이 필요합니다.',
                                variant: 'destructive',
                              });
                              return;
                            }

                            if (!confirm(`정말로 "${device.deviceId}" 기기를 삭제하시겠습니까?\n\n이 작업은 되돌릴 수 없습니다.`)) {
                              return;
                            }

                            try {
                              await deleteDevice(device.id, token);
                              toast({
                                title: '기기 삭제 완료',
                                description: `${device.deviceId} 기기가 삭제되었습니다.`,
                              });
                              // 기기 목록 새로고침
                              await refetchDevices();
                            } catch (error) {
                              toast({
                                title: '기기 삭제 실패',
                                description: error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.',
                                variant: 'destructive',
                              });
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          삭제
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 안내 카드 */}
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-900">사용 안내</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-blue-800 space-y-2">
            <p>• 등록 전 확인사항: 로그인 상태, 사용자 역할, 환자 등록 여부를 확인합니다.</p>
            <p>• 등록 후 확인사항: 기기 등록 상태, 배터리 레벨, 연결 상태를 확인합니다.</p>
            <p>• 위치 데이터 수신 테스트: API 엔드포인트가 정상적으로 작동하는지 확인합니다.</p>
            <p>• 전체 확인 버튼을 클릭하면 모든 항목을 자동으로 확인합니다.</p>
            <p>• API 테스트 섹션에서 각 API를 직접 호출하고 요청/응답을 확인할 수 있습니다.</p>
            <p className="pt-2 border-t border-blue-300">
              <strong>지원 기기:</strong>
            </p>
            <p>• 갤럭시 스마트 태그2: BLE 타입으로 등록 (UWB 정밀 탐색 지원)</p>
            <p>• 갤럭시 워치: GPS 타입으로 등록 권장 (실내에서는 BLE로 자동 전환)</p>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

// 기기 등록 API 테스트 컴포넌트
function DeviceRegisterTest({
  patients,
  token,
  onSuccess,
}: {
  patients: Array<{ id: string; name: string }>;
  token: string;
  onSuccess: () => void;
}) {
  const { toast } = useToast();
  const [patientId, setPatientId] = useState('');
  const [deviceId, setDeviceId] = useState('galaxy-smarttag2-001');
  const [deviceType, setDeviceType] = useState<'BLE' | 'LoRa' | 'GPS'>('BLE');
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [isActive, setIsActive] = useState(true);
  const [requestBody, setRequestBody] = useState('');
  const [response, setResponse] = useState<any>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const body = {
      patientId,
      deviceId,
      deviceType,
      batteryLevel,
      isActive,
    };
    setRequestBody(JSON.stringify(body, null, 2));
  }, [patientId, deviceId, deviceType, batteryLevel, isActive]);

  const handleTest = async () => {
    if (!patientId || !deviceId) {
      toast({
        title: '입력 오류',
        description: '환자와 기기 ID를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setResponse(null);
    setStatusCode(null);

    try {
      const res = await fetch('/api/devices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: requestBody,
      });

      const data = await res.json();
      setStatusCode(res.status);
      setResponse(data);

      if (res.ok) {
        const message = data.message || '기기가 성공적으로 등록되었습니다.';
        toast({
          title: res.status === 200 ? '기기 업데이트 완료' : '테스트 성공',
          description: message,
        });
        onSuccess();
      } else {
        const errorMessage = data.error || '기기 등록에 실패했습니다.';
        let errorDetails = '';
        
        // 409 Conflict (중복) 오류인 경우 더 명확한 메시지
        if (res.status === 409) {
          errorDetails = '\n\n이 기기는 이미 다른 환자에게 등록되어 있습니다.';
        } else if (data.details) {
          errorDetails = `\n\n상세: ${data.details}`;
        }
        
        console.error('[Device Register Test] API 오류:', {
          status: res.status,
          error: data.error,
          details: data.details,
          existingDevice: data.existingDevice,
          fullResponse: data,
        });
        toast({
          title: res.status === 409 ? '기기 중복 오류' : '테스트 실패',
          description: `${errorMessage}${errorDetails}`,
          variant: 'destructive',
        });
      }
    } catch (error) {
      setResponse({ error: error instanceof Error ? error.message : '알 수 없는 오류' });
      toast({
        title: '테스트 실패',
        description: 'API 호출 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '복사 완료',
      description: '클립보드에 복사되었습니다.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="test-patient">환자 선택 *</Label>
          <Select value={patientId} onValueChange={setPatientId}>
            <SelectTrigger>
              <SelectValue placeholder="환자를 선택하세요" />
            </SelectTrigger>
            <SelectContent>
              {patients.map((patient) => (
                <SelectItem key={patient.id} value={patient.id}>
                  {patient.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-device-id">기기 ID *</Label>
          <Input
            id="test-device-id"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            placeholder="galaxy-smarttag2-001 또는 galaxy-watch-001"
          />
          <p className="text-xs text-muted-foreground">
            갤럭시 스마트 태그2: galaxy-smarttag2-xxx | 갤럭시 워치: galaxy-watch-xxx
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-device-type">기기 타입</Label>
          <Select
            value={deviceType}
            onValueChange={(value) => setDeviceType(value as 'BLE' | 'LoRa' | 'GPS')}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="BLE">BLE (갤럭시 스마트 태그2)</SelectItem>
              <SelectItem value="GPS">GPS (갤럭시 워치)</SelectItem>
              <SelectItem value="LoRa">LoRa</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            갤럭시 스마트 태그2는 BLE, 갤럭시 워치는 GPS를 선택하세요
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-battery">배터리 레벨 (0-100)</Label>
          <Input
            id="test-battery"
            type="number"
            min="0"
            max="100"
            value={batteryLevel}
            onChange={(e) => setBatteryLevel(parseInt(e.target.value) || 100)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>요청 본문</Label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => copyToClipboard(requestBody)}
          >
            <Copy className="h-4 w-4 mr-1" />
            복사
          </Button>
        </div>
        <Textarea
          value={requestBody}
          readOnly
          className="font-mono text-sm min-h-[150px]"
        />
      </div>

      <Button onClick={handleTest} disabled={isLoading || !token} className="w-full">
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            테스트 중...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            API 테스트 실행
          </>
        )}
      </Button>

      {(response || statusCode) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>응답 결과</Label>
            <div className="flex items-center gap-2">
              {statusCode && (
                <Badge
                  variant={statusCode >= 200 && statusCode < 300 ? 'default' : 'destructive'}
                >
                  {statusCode}
                </Badge>
              )}
              {response && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                >
                  <Copy className="h-4 w-4 mr-1" />
                  복사
                </Button>
              )}
            </div>
          </div>
          <Textarea
            value={JSON.stringify(response, null, 2)}
            readOnly
            className="font-mono text-sm min-h-[200px]"
          />
        </div>
      )}
    </div>
  );
}

// 위치 데이터 수신 API 테스트 컴포넌트
function LocationReceiveTest({
  deviceId,
  onDeviceIdChange,
}: {
  deviceId: string;
  onDeviceIdChange: (value: string) => void;
}) {
  const { toast } = useToast();
  const [testDeviceId, setTestDeviceId] = useState(deviceId);
  const [latitude, setLatitude] = useState(37.5665);
  const [longitude, setLongitude] = useState(126.9780);
  const [accuracy, setAccuracy] = useState(10.0);
  const [batteryLevel, setBatteryLevel] = useState(85);
  const [signalStrength, setSignalStrength] = useState(-65);
  const [requestBody, setRequestBody] = useState('');
  const [response, setResponse] = useState<any>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setTestDeviceId(deviceId);
  }, [deviceId]);

  useEffect(() => {
    const body = {
      deviceId: testDeviceId,
      location: {
        latitude,
        longitude,
        accuracy,
        timestamp: new Date().toISOString(),
      },
      batteryLevel,
      signalStrength,
    };
    setRequestBody(JSON.stringify(body, null, 2));
  }, [testDeviceId, latitude, longitude, accuracy, batteryLevel, signalStrength]);

  const handleTest = async () => {
    if (!testDeviceId) {
      toast({
        title: '입력 오류',
        description: '기기 ID를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setResponse(null);
    setStatusCode(null);

    try {
      const res = await fetch('/api/location/receive', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: requestBody,
      });

      const data = await res.json();
      setStatusCode(res.status);
      setResponse(data);

      if (res.ok) {
        toast({
          title: '테스트 성공',
          description: '위치 데이터가 성공적으로 수신되었습니다.',
        });
      } else {
        toast({
          title: '테스트 실패',
          description: data.error || '위치 데이터 수신에 실패했습니다.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setResponse({ error: error instanceof Error ? error.message : '알 수 없는 오류' });
      toast({
        title: '테스트 실패',
        description: 'API 호출 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '복사 완료',
      description: '클립보드에 복사되었습니다.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="test-location-device-id">기기 ID *</Label>
          <Input
            id="test-location-device-id"
            value={testDeviceId}
            onChange={(e) => {
              setTestDeviceId(e.target.value);
              onDeviceIdChange(e.target.value);
            }}
            placeholder="galaxy-smarttag2-001 또는 galaxy-watch-001"
          />
          <p className="text-xs text-muted-foreground">
            갤럭시 스마트 태그2 또는 갤럭시 워치의 기기 ID를 입력하세요
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-latitude">위도 *</Label>
          <Input
            id="test-latitude"
            type="number"
            step="0.000001"
            value={latitude}
            onChange={(e) => setLatitude(parseFloat(e.target.value) || 0)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-longitude">경도 *</Label>
          <Input
            id="test-longitude"
            type="number"
            step="0.000001"
            value={longitude}
            onChange={(e) => setLongitude(parseFloat(e.target.value) || 0)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-accuracy">정확도 (미터)</Label>
          <Input
            id="test-accuracy"
            type="number"
            step="0.1"
            value={accuracy}
            onChange={(e) => setAccuracy(parseFloat(e.target.value) || 0)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-location-battery">배터리 레벨</Label>
          <Input
            id="test-location-battery"
            type="number"
            min="0"
            max="100"
            value={batteryLevel}
            onChange={(e) => setBatteryLevel(parseInt(e.target.value) || 0)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="test-signal">신호 강도 (dBm)</Label>
          <Input
            id="test-signal"
            type="number"
            value={signalStrength}
            onChange={(e) => setSignalStrength(parseInt(e.target.value) || 0)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>요청 본문</Label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => copyToClipboard(requestBody)}
          >
            <Copy className="h-4 w-4 mr-1" />
            복사
          </Button>
        </div>
        <Textarea
          value={requestBody}
          readOnly
          className="font-mono text-sm min-h-[150px]"
        />
      </div>

      <Button onClick={handleTest} disabled={isLoading} className="w-full">
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            테스트 중...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            API 테스트 실행
          </>
        )}
      </Button>

      {(response || statusCode) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>응답 결과</Label>
            <div className="flex items-center gap-2">
              {statusCode && (
                <Badge
                  variant={statusCode >= 200 && statusCode < 300 ? 'default' : 'destructive'}
                >
                  {statusCode}
                </Badge>
              )}
              {response && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                >
                  <Copy className="h-4 w-4 mr-1" />
                  복사
                </Button>
              )}
            </div>
          </div>
          <Textarea
            value={JSON.stringify(response, null, 2)}
            readOnly
            className="font-mono text-sm min-h-[200px]"
          />
        </div>
      )}
    </div>
  );
}

// 기기 목록 조회 API 테스트 컴포넌트
function DeviceListTest({
  patients,
  token,
  selectedPatientId,
  onPatientSelect,
}: {
  patients: Array<{ id: string; name: string }>;
  token: string;
  selectedPatientId: string;
  onPatientSelect: (value: string) => void;
}) {
  const { toast } = useToast();
  const [testPatientId, setTestPatientId] = useState(selectedPatientId);
  const [response, setResponse] = useState<any>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [requestUrl, setRequestUrl] = useState('');

  useEffect(() => {
    setTestPatientId(selectedPatientId);
  }, [selectedPatientId]);

  useEffect(() => {
    if (testPatientId) {
      setRequestUrl(`GET /api/devices?patientId=${testPatientId}`);
    } else {
      setRequestUrl('GET /api/devices?patientId={patientId}');
    }
  }, [testPatientId]);

  const handleTest = async () => {
    if (!testPatientId) {
      toast({
        title: '입력 오류',
        description: '환자를 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    if (!token) {
      toast({
        title: '인증 오류',
        description: '로그인이 필요합니다.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setResponse(null);
    setStatusCode(null);

    try {
      const res = await fetch(`/api/devices?patientId=${testPatientId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      setStatusCode(res.status);
      setResponse(data);

      if (res.ok) {
        toast({
          title: '테스트 성공',
          description: `기기 목록을 성공적으로 조회했습니다. (${data.devices?.length || 0}개)`,
        });
        onPatientSelect(testPatientId);
      } else {
        toast({
          title: '테스트 실패',
          description: data.error || '기기 목록 조회에 실패했습니다.',
          variant: 'destructive',
        });
      }
    } catch (error) {
      setResponse({ error: error instanceof Error ? error.message : '알 수 없는 오류' });
      toast({
        title: '테스트 실패',
        description: 'API 호출 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '복사 완료',
      description: '클립보드에 복사되었습니다.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="test-list-patient">환자 선택 *</Label>
        <Select
          value={testPatientId}
          onValueChange={(value) => {
            setTestPatientId(value);
            onPatientSelect(value);
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="환자를 선택하세요" />
          </SelectTrigger>
          <SelectContent>
            {patients.map((patient) => (
              <SelectItem key={patient.id} value={patient.id}>
                {patient.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label>요청 URL</Label>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => copyToClipboard(requestUrl)}
          >
            <Copy className="h-4 w-4 mr-1" />
            복사
          </Button>
        </div>
        <Input value={requestUrl} readOnly className="font-mono text-sm" />
      </div>

      <Button onClick={handleTest} disabled={isLoading || !token} className="w-full">
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            테스트 중...
          </>
        ) : (
          <>
            <Send className="h-4 w-4 mr-2" />
            API 테스트 실행
          </>
        )}
      </Button>

      {(response || statusCode) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>응답 결과</Label>
            <div className="flex items-center gap-2">
              {statusCode && (
                <Badge
                  variant={statusCode >= 200 && statusCode < 300 ? 'default' : 'destructive'}
                >
                  {statusCode}
                </Badge>
              )}
              {response && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(JSON.stringify(response, null, 2))}
                >
                  <Copy className="h-4 w-4 mr-1" />
                  복사
                </Button>
              )}
            </div>
          </div>
          <Textarea
            value={JSON.stringify(response, null, 2)}
            readOnly
            className="font-mono text-sm min-h-[200px]"
          />
        </div>
      )}
    </div>
  );
}

