'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePatients } from '@/hooks/use-patients';
import { useAuthStore } from '@/store/auth-store';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Radio, Plus, Trash2, Battery, Signal, Sparkles, Loader2 } from 'lucide-react';
import { HelpTooltip } from '@/components/common/help-tooltip';
import { SimulatorModeGuide } from './simulator-mode-guide';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { FormField } from '@/components/ui/form-field';
import { NumberInput } from '@/components/ui/number-input';
import { SmartThingsSettings } from './smartthings-settings';
import { SuccessDialog } from '@/components/common/success-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toUserFriendlyError, getErrorFromStatusCode } from '@/lib/utils/error-handler';
import type { Device, SimulatorConfig } from '@/lib/location/types';

async function createDevice(
  data: Omit<Device, 'id' | 'createdAt' | 'updatedAt'>,
  token: string,
  getNewToken?: () => Promise<string | null>
): Promise<Device> {
  const makeRequest = async (authToken: string) => {
    const response = await fetch('/api/devices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      const error = new Error(errorData.error || 'Failed to create device');
      (error as any).status = response.status;
      throw error;
    }

    const result = await response.json();
    return result.device;
  };

  try {
    return await makeRequest(token);
  } catch (error: any) {
    // 401 에러 발생 시 토큰 갱신 시도
    if (error.status === 401 && getNewToken) {
      try {
        console.log('[createDevice] 토큰 만료, 갱신 시도...');
        const newToken = await getNewToken();
        
        if (newToken) {
          console.log('[createDevice] 토큰 갱신 성공, 재시도...');
          return await makeRequest(newToken);
        }
      } catch (refreshError) {
        console.error('[createDevice] 토큰 갱신 실패:', refreshError);
        // 갱신 실패 시 원래 에러 throw
      }
    }
    
    // 갱신 실패했거나 갱신 함수가 없으면 원래 에러 throw
    throw error;
  }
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
    throw new Error(error.error || 'Failed to delete device');
  }
}

export function DeviceSettings() {
  const { token, refreshAuth } = useAuthStore();
  const { toast } = useToast();
  const { data: patients } = usePatients();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [deviceId, setDeviceId] = useState('');
  const [deviceType, setDeviceType] = useState<'BLE' | 'LoRa' | 'GPS'>('BLE');
  const [locationServiceProvider, setLocationServiceProvider] = useState<'smarttag' | 'traccar' | 'simulator'>('simulator');
  const [simulationId, setSimulationId] = useState('default');
  const [pollingInterval, setPollingInterval] = useState(5);
  const [autoStart, setAutoStart] = useState(true);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [successMessage, setSuccessMessage] = useState({ title: '', description: '' });
  const [showProviderChangeDialog, setShowProviderChangeDialog] = useState(false);
  const [pendingProvider, setPendingProvider] = useState<'smarttag' | 'traccar' | 'simulator' | null>(null);

  const createMutation = useMutation({
    mutationFn: async (data: Omit<Device, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!token) throw new Error('Token is required');
      
      // 토큰 갱신 함수 제공
      const getNewToken = async (): Promise<string | null> => {
        try {
          await refreshAuth();
          const { token: newToken } = useAuthStore.getState();
          return newToken;
        } catch (error) {
          console.error('[createMutation] 토큰 갱신 실패:', error);
          return null;
        }
      };
      
      return createDevice(data, token, getNewToken);
    },
    onSuccess: (device) => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      
      // 중요한 작업이므로 성공 다이얼로그 표시
      const isSimulator = device.locationServiceProvider === 'simulator';
      setSuccessMessage({
        title: '기기 등록 완료',
        description: isSimulator
          ? '시뮬레이션 모드로 기기가 성공적으로 등록되었습니다. 위치 수집이 자동으로 시작됩니다.'
          : '스마트 태그가 성공적으로 등록되었습니다.',
      });
      setShowSuccessDialog(true);
      
      setIsDialogOpen(false);
      setSelectedPatientId('');
      setDeviceId('');
      setDeviceType('BLE');
      setLocationServiceProvider('simulator');
      setSimulationId('default');
      setPollingInterval(5);
      setAutoStart(true);
    },
    onError: (error: Error) => {
      const status = (error as any).status;
      
      // 401 에러인 경우 로그인 페이지로 리다이렉트
      if (status === 401) {
        toast({
          title: '인증 오류',
          description: '로그인이 만료되었습니다. 다시 로그인해주세요.',
          variant: 'destructive',
        });
        setTimeout(() => {
          window.location.href = '/auth/login';
        }, 1500);
        return;
      }
      
      // 409 에러 (기기 ID 중복)에 대한 특별 처리
      if (status === 409) {
        const isDeviceIdConflict = error.message.includes('이미 다른 환자에게 등록되어 있습니다');
        
        if (isDeviceIdConflict && locationServiceProvider === 'simulator') {
          // 시뮬레이션 모드에서 중복 발생 시 자동으로 새 ID 생성 제안
          const timestamp = Date.now();
          const random = Math.random().toString(36).substring(2, 8);
          const newDeviceId = `simulator-${timestamp}-${random}`;
          
          toast({
            title: '기기 ID 중복',
            description: '이미 사용 중인 기기 ID입니다. 새로운 ID로 자동 생성합니다.',
            variant: 'destructive',
            action: (
              <button
                onClick={async () => {
                  setDeviceId(newDeviceId);
                  // 자동으로 재시도
                  try {
                    await createMutation.mutateAsync({
                      patientId: selectedPatientId,
                      deviceId: newDeviceId,
                      deviceType,
                      batteryLevel: 100,
                      lastSeen: new Date(),
                      isActive: true,
                      locationServiceProvider,
                      simulatorConfig: locationServiceProvider === 'simulator'
                        ? {
                            simulationId,
                            pollingInterval,
                            autoStart,
                            batteryLevel: 100,
                          }
                        : undefined,
                    });
                  } catch (retryError) {
                    // 재시도 실패는 별도로 처리하지 않음 (기본 에러 핸들러가 처리)
                    console.error('[Device Settings] 재시도 실패:', retryError);
                  }
                }}
                className="text-xs underline"
              >
                새 ID로 등록
              </button>
            ),
          });
          return;
        } else {
          // 실제 디바이스인 경우 사용자에게 명확한 안내
          toast({
            title: '기기 ID 중복',
            description: error.message + ' 다른 기기 ID를 사용하거나 기존 기기를 확인해주세요.',
            variant: 'destructive',
          });
          return;
        }
      }
      
      const userFriendlyError = status
        ? getErrorFromStatusCode(status, error.message)
        : toUserFriendlyError(error);
      
      toast({
        title: '기기 등록 실패',
        description: userFriendlyError.message,
        variant: 'destructive',
        action: userFriendlyError.canRetry ? (
          <button
            onClick={() => {
              // 재시도 로직은 mutation을 다시 트리거해야 함
              window.location.reload();
            }}
            className="text-xs underline"
          >
            다시 시도
          </button>
        ) : undefined,
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (deviceId: string) => {
      if (!token) throw new Error('Token is required');
      return deleteDevice(deviceId, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      toast({
        title: '기기 삭제 완료',
        description: '스마트 태그가 성공적으로 삭제되었습니다.',
      });
    },
    onError: (error: Error) => {
      toast({
        title: '기기 삭제 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleSubmit = async () => {
    // 환자 확인
    if (!patients || patients.length === 0) {
      toast({
        title: '환자 등록 필요',
        description: '기기를 등록하려면 먼저 환자를 등록해주세요.',
        variant: 'destructive',
        action: (
          <button
            onClick={() => {
              setIsDialogOpen(false);
              window.location.href = '/caregiver/register';
            }}
            className="text-xs underline"
          >
            환자 등록하러 가기
          </button>
        ),
      });
      return;
    }

    if (!selectedPatientId) {
      toast({
        title: '입력 오류',
        description: '환자를 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    // 시뮬레이션 모드에서 기기 ID가 없으면 자동 생성 (더 고유한 ID 생성)
    let finalDeviceId = deviceId;
    if (!finalDeviceId.trim() && locationServiceProvider === 'simulator') {
      // 타임스탬프 + 랜덤 문자열로 고유한 ID 생성
      const timestamp = Date.now();
      const random = Math.random().toString(36).substring(2, 8);
      finalDeviceId = `simulator-${timestamp}-${random}`;
      setDeviceId(finalDeviceId);
    }

    if (!finalDeviceId.trim()) {
      toast({
        title: '입력 오류',
        description: '기기 ID를 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    const simulatorConfig: SimulatorConfig | undefined = 
      locationServiceProvider === 'simulator'
        ? {
            simulationId,
            pollingInterval,
            autoStart,
            batteryLevel: 100,
          }
        : undefined;

    await createMutation.mutateAsync({
      patientId: selectedPatientId,
      deviceId: finalDeviceId,
      deviceType,
      batteryLevel: 100,
      lastSeen: new Date(),
      isActive: true,
      locationServiceProvider,
      simulatorConfig,
    });
  };

  // 모든 환자의 기기 목록 가져오기
  const allDevices: Device[] = [];
  // TODO: 여러 환자의 기기를 한 번에 가져오는 API가 필요할 수 있음

  return (
    <div className="space-y-4">
      <SmartThingsSettings />
      
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5" />
            <CardTitle>기기 연동</CardTitle>
          </div>
          <CardDescription>
            스마트 태그를 등록하고 관리할 수 있습니다.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
        <Dialog 
          open={isDialogOpen} 
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            // 다이얼로그가 열릴 때 시뮬레이션 모드로 초기화하고 기기 ID 자동 생성
            if (open) {
              setLocationServiceProvider('simulator');
              if (!deviceId.trim()) {
                // 타임스탬프 + 랜덤 문자열로 고유한 ID 생성
                const timestamp = Date.now();
                const random = Math.random().toString(36).substring(2, 8);
                const autoId = `simulator-${timestamp}-${random}`;
                setDeviceId(autoId);
              }
            }
          }}
        >
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              스마트 태그 등록
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>스마트 태그 등록</DialogTitle>
              <DialogDescription>
                환자에게 연결할 스마트 태그를 등록하세요.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="patient">환자 선택</Label>
                {!patients || patients.length === 0 ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <p className="text-sm text-amber-900 dark:text-amber-100 mb-3">
                      등록된 환자가 없습니다. 먼저 환자를 등록해주세요.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsDialogOpen(false);
                        window.location.href = '/caregiver/register';
                      }}
                    >
                      환자 등록하러 가기
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={selectedPatientId}
                    onValueChange={setSelectedPatientId}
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
                )}
              </div>

              <FormField
                label="기기 ID"
                required
                helpText={
                  locationServiceProvider === 'simulator'
                    ? '시뮬레이션 모드에서는 자동 생성되거나 임의의 ID를 입력할 수 있습니다'
                    : '디바이스의 고유 ID를 입력하세요'
                }
                example={locationServiceProvider === 'simulator' ? 'simulator-001' : 'RF7Y9B6RCFXAMB'}
              >
                <div className="flex gap-2">
                  <Input
                    id="deviceId"
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value)}
                    placeholder={locationServiceProvider === 'simulator' ? 'simulator-001' : 'RF7Y9B6RCFXAMB'}
                    className={!deviceId.trim() ? 'border-destructive' : ''}
                  />
                  {locationServiceProvider === 'simulator' && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // 시뮬레이션 모드에서 기기 ID 자동 생성 (더 고유한 ID 생성)
                        const timestamp = Date.now();
                        const random = Math.random().toString(36).substring(2, 8);
                        const autoId = `simulator-${timestamp}-${random}`;
                        setDeviceId(autoId);
                      }}
                    >
                      자동 생성
                    </Button>
                  )}
                </div>
              </FormField>

              <div className="space-y-2">
                <Label htmlFor="deviceType">기기 타입</Label>
                <Select
                  value={deviceType}
                  onValueChange={(value) =>
                    setDeviceType(value as 'BLE' | 'LoRa' | 'GPS')
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BLE">BLE</SelectItem>
                    <SelectItem value="LoRa">LoRa</SelectItem>
                    <SelectItem value="GPS">GPS</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="locationServiceProvider">위치 서비스 제공자</Label>
                  <HelpTooltip 
                    content="위치 데이터를 제공하는 서비스를 선택합니다. 시뮬레이션 모드는 실제 디바이스 없이 테스트할 수 있습니다." 
                    size="sm"
                  />
                  <SimulatorModeGuide />
                </div>
                <Select
                  value={locationServiceProvider}
                  onValueChange={(value) => {
                    const newProvider = value as 'smarttag' | 'traccar' | 'simulator';
                    // 위치 서비스 제공자 변경 시 확인 다이얼로그 표시
                    if (locationServiceProvider !== newProvider) {
                      setPendingProvider(newProvider);
                      setShowProviderChangeDialog(true);
                    } else {
                      setLocationServiceProvider(newProvider);
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="simulator">
                      <span className="flex items-center gap-2">
                        <span>시뮬레이션 모드</span>
                        <Badge variant="secondary" className="text-xs">
                          <Sparkles className="h-3 w-3 mr-1" />
                          권장
                        </Badge>
                      </span>
                    </SelectItem>
                    <SelectItem value="smarttag">Smart Tag2</SelectItem>
                    <SelectItem value="traccar">Traccar</SelectItem>
                  </SelectContent>
                </Select>
                <div className="space-y-1 text-xs text-muted-foreground">
                  {locationServiceProvider === 'simulator' && (
                    <p className="flex items-start gap-1">
                      <span className="text-primary">•</span>
                      <span>실제 디바이스 없이 바로 테스트 가능합니다</span>
                    </p>
                  )}
                  {locationServiceProvider === 'smarttag' && (
                    <p className="flex items-start gap-1">
                      <span className="text-muted-foreground">•</span>
                      <span>삼성 스마트싱스 연동이 필요합니다</span>
                    </p>
                  )}
                  {locationServiceProvider === 'traccar' && (
                    <p className="flex items-start gap-1">
                      <span className="text-muted-foreground">•</span>
                      <span>Traccar 서버 연동이 필요합니다</span>
                    </p>
                  )}
                </div>
              </div>

              {locationServiceProvider === 'simulator' && (
                <div className="space-y-4 p-4 bg-primary/5 rounded-lg border border-primary/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      <p className="text-sm font-medium">시뮬레이션 모드 설정</p>
                      <Badge variant="outline" className="text-xs">
                        테스트 모드
                      </Badge>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <a href="/tracking-test" target="_blank" className="text-xs">
                        트래킹 테스트 보기
                      </a>
                    </Button>
                  </div>
                  
                  <FormField
                    label="Simulation ID"
                    helpText="Simulator에서 사용하는 시뮬레이션 ID"
                    example="default"
                  >
                    <Input
                      id="simulationId"
                      value={simulationId}
                      onChange={(e) => setSimulationId(e.target.value)}
                      placeholder="default"
                    />
                  </FormField>

                  <FormField
                    label="폴링 간격 (초)"
                    helpText="Simulator에서 위치 데이터를 조회하는 간격 (권장: 5초)"
                  >
                    <NumberInput
                      value={pollingInterval}
                      onChange={setPollingInterval}
                      min={1}
                      max={60}
                      step={1}
                      showStepper={true}
                      showSlider={true}
                    />
                  </FormField>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="autoStart"
                      checked={autoStart}
                      onCheckedChange={(checked) => setAutoStart(checked === true)}
                    />
                    <Label
                      htmlFor="autoStart"
                      className="text-sm font-normal cursor-pointer"
                    >
                      자동 시작
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      디바이스 등록 시 자동으로 위치 수집 시작 (권장)
                    </p>
                  </div>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={createMutation.isPending}
              >
                취소
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={
                  createMutation.isPending || 
                  !patients || 
                  patients.length === 0 || 
                  !selectedPatientId || 
                  (!deviceId.trim() && locationServiceProvider !== 'simulator')
                }
              >
                {createMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    등록 중...
                  </>
                ) : (
                  '등록'
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <SuccessDialog
          open={showSuccessDialog}
          onOpenChange={setShowSuccessDialog}
          title={successMessage.title}
          description={successMessage.description}
          actionLabel="확인"
        />

        {/* 위치 서비스 제공자 변경 확인 다이얼로그 */}
        <AlertDialog open={showProviderChangeDialog} onOpenChange={setShowProviderChangeDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>위치 서비스 제공자 변경</AlertDialogTitle>
              <AlertDialogDescription className="space-y-3">
                {pendingProvider === 'simulator' && (
                  <>
                    <p>
                      시뮬레이션 모드로 변경하시겠습니까?
                    </p>
                    <div className="bg-primary/5 p-3 rounded-lg space-y-2 text-sm">
                      <p className="font-medium">시뮬레이션 모드의 장점:</p>
                      <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                        <li>실제 디바이스 없이 즉시 테스트 가능</li>
                        <li>모든 기능을 바로 체험할 수 있음</li>
                        <li>나중에 실제 디바이스로 전환 가능</li>
                      </ul>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      시뮬레이션 데이터는 실제 데이터와 구분되어 표시됩니다.
                    </p>
                  </>
                )}
                {(pendingProvider === 'smarttag' || pendingProvider === 'traccar') && (
                  <>
                    <p>
                      실제 디바이스 모드로 변경하시겠습니까?
                    </p>
                    <div className="bg-amber-50 dark:bg-amber-950/20 p-3 rounded-lg space-y-2 text-sm">
                      <p className="font-medium">변경 전 확인사항:</p>
                      <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                        <li>실제 디바이스가 준비되어 있어야 합니다</li>
                        {pendingProvider === 'smarttag' && (
                          <li>삼성 스마트싱스 앱에 디바이스가 등록되어 있어야 합니다</li>
                        )}
                        {pendingProvider === 'traccar' && (
                          <li>Traccar 서버가 실행 중이어야 합니다</li>
                        )}
                        <li>시뮬레이션 데이터는 별도로 보관되며, 실제 데이터와 구분됩니다</li>
                      </ul>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      실제 디바이스 연결 가이드는 설정 페이지에서 확인할 수 있습니다.
                    </p>
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setPendingProvider(null)}>
                취소
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (pendingProvider) {
                    setLocationServiceProvider(pendingProvider);
                    setPendingProvider(null);
                    setShowProviderChangeDialog(false);
                  }
                }}
              >
                변경하기
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {allDevices.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-6">
                <Radio className="h-10 w-10 text-primary" />
              </div>
              <h3 className="text-lg font-semibold mb-2">등록된 기기가 없습니다</h3>
              <p className="text-sm text-muted-foreground mb-6 text-center max-w-md">
                시뮬레이션 모드를 사용하면 실제 디바이스 없이도 앱의 모든 기능을 바로 테스트할 수 있습니다.
              </p>
              <div className="w-full max-w-md space-y-3 mb-6">
                <div className="flex items-start gap-3 p-3 bg-primary/5 rounded-lg border border-primary/20">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold mt-0.5 flex-shrink-0">
                    <span>✓</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">시뮬레이션 모드 (권장)</p>
                    <p className="text-xs text-muted-foreground">실제 디바이스 없이 바로 테스트 가능</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-muted text-muted-foreground text-xs font-semibold mt-0.5 flex-shrink-0">
                    <span>2</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium">Smart Tag2 또는 Traccar</p>
                    <p className="text-xs text-muted-foreground">실제 디바이스 연동 (선택사항)</p>
                  </div>
                </div>
              </div>
              <Button 
                onClick={() => {
                  // 환자가 없으면 안내
                  if (!patients || patients.length === 0) {
                    toast({
                      title: '환자 등록 필요',
                      description: '시뮬레이션 모드를 시작하려면 먼저 환자를 등록해주세요.',
                      variant: 'destructive',
                      action: (
                        <button
                          onClick={() => {
                            window.location.href = '/caregiver/register';
                          }}
                          className="text-xs underline"
                        >
                          환자 등록하러 가기
                        </button>
                      ),
                    });
                    return;
                  }
                  setIsDialogOpen(true);
                }} 
                size="lg"
              >
                <STANDARD_ICONS.action.add className={getIconSize('sm') + ' mr-2'} />
                시뮬레이션 모드로 시작하기
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {allDevices.map((device) => (
              <Card key={device.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                        <Radio className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{device.deviceId}</p>
                        <div className="flex items-center gap-4 mt-1">
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Battery className="h-3 w-3" />
                            <span>{device.batteryLevel}%</span>
                          </div>
                          <div className="flex items-center gap-1 text-sm text-muted-foreground">
                            <Signal className="h-3 w-3" />
                            <span>{device.deviceType}</span>
                          </div>
                          {device.locationServiceProvider && (
                            <Badge
                              variant={device.locationServiceProvider === 'simulator' ? 'secondary' : 'outline'}
                              className="text-xs"
                            >
                              {device.locationServiceProvider === 'simulator' && (
                                <Sparkles className="h-3 w-3 mr-1" />
                              )}
                              {device.locationServiceProvider === 'simulator'
                                ? '시뮬레이션'
                                : device.locationServiceProvider === 'smarttag'
                                ? 'Smart Tag2'
                                : 'Traccar'}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      onClick={() => deleteMutation.mutate(device.id)}
                      aria-label={`${device.deviceId} 기기 삭제`}
                    >
                      <STANDARD_ICONS.action.delete className={getIconSize('sm')} aria-hidden="true" />
                      <span className="sr-only">삭제</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        </CardContent>
      </Card>
    </div>
  );
}

