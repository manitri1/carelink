'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/store/auth-store';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Smartphone, CheckCircle2, XCircle, RefreshCw, Link2 } from 'lucide-react';

/**
 * SmartThings 토큰 상태 확인
 */
async function getSmartThingsStatus(token: string): Promise<{
  connected: boolean;
  expiresAt?: string;
}> {
  const response = await fetch('/api/smartthings/status', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    // 404는 토큰이 없는 정상적인 상태 (연결되지 않음)
    if (response.status === 404) {
      return { connected: false };
    }
    // 다른 에러는 예외로 처리
    const errorData = await response.json().catch(() => ({ error: 'Failed to fetch SmartThings status' }));
    throw new Error(errorData.error || 'Failed to fetch SmartThings status');
  }

  const data = await response.json();
  return data;
}

/**
 * SmartThings 인증 시작
 */
async function startSmartThingsAuth(token: string): Promise<{ authUrl: string }> {
  const response = await fetch('/api/smartthings/auth', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to start authentication');
  }

  return response.json();
}

/**
 * SmartThings 동기화 실행
 */
async function syncSmartThings(token: string, deviceId?: string): Promise<void> {
  const response = await fetch('/api/smartthings/sync', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ deviceId }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Sync failed');
  }
}

/**
 * SmartThings 연결 해제
 */
async function disconnectSmartThings(token: string): Promise<void> {
  const response = await fetch('/api/smartthings/disconnect', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Disconnect failed');
  }
}

export function SmartThingsSettings() {
  const { token, user } = useAuthStore();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isConnecting, setIsConnecting] = useState(false);

  // URL 파라미터에서 연결 상태 확인
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('smartthings') === 'connected') {
      toast({
        title: 'SmartThings 연결 완료',
        description: 'SmartThings 계정이 성공적으로 연결되었습니다.',
      });
      // URL 정리
      window.history.replaceState({}, '', window.location.pathname);
      queryClient.invalidateQueries({ queryKey: ['smartthings-status'] });
    }
    
    const error = params.get('error');
    if (error) {
      toast({
        title: 'SmartThings 연결 실패',
        description: decodeURIComponent(error),
        variant: 'destructive',
      });
      // URL 정리
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [toast, queryClient]);

  // SmartThings 연결 상태 조회
  const { data: status, isLoading } = useQuery({
    queryKey: ['smartthings-status'],
    queryFn: () => {
      if (!token) throw new Error('Token is required');
      return getSmartThingsStatus(token);
    },
    enabled: !!token,
    refetchInterval: 60000, // 1분마다 상태 확인
  });

  // 동기화 Mutation
  const syncMutation = useMutation({
    mutationFn: (deviceId?: string) => {
      if (!token) throw new Error('Token is required');
      return syncSmartThings(token, deviceId);
    },
    onSuccess: () => {
      toast({
        title: '동기화 완료',
        description: '기기 위치 데이터가 성공적으로 동기화되었습니다.',
      });
      queryClient.invalidateQueries({ queryKey: ['devices'] });
      queryClient.invalidateQueries({ queryKey: ['location'] });
    },
    onError: (error: Error) => {
      toast({
        title: '동기화 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // 연결 해제 Mutation
  const disconnectMutation = useMutation({
    mutationFn: () => {
      if (!token) throw new Error('Token is required');
      return disconnectSmartThings(token);
    },
    onSuccess: () => {
      toast({
        title: '연결 해제 완료',
        description: 'SmartThings 계정 연결이 해제되었습니다.',
      });
      queryClient.invalidateQueries({ queryKey: ['smartthings-status'] });
    },
    onError: (error: Error) => {
      toast({
        title: '연결 해제 실패',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const handleConnect = async () => {
    if (!token) {
      toast({
        title: '인증 필요',
        description: '로그인이 필요합니다.',
        variant: 'destructive',
      });
      return;
    }

    setIsConnecting(true);
    try {
      const { authUrl } = await startSmartThingsAuth(token);
      // 새 창에서 OAuth 인증 페이지 열기
      window.location.href = authUrl;
    } catch (error) {
      toast({
        title: '연결 실패',
        description: error instanceof Error ? error.message : 'SmartThings 연결을 시작할 수 없습니다.',
        variant: 'destructive',
      });
      setIsConnecting(false);
    }
  };

  const handleSync = () => {
    syncMutation.mutate();
  };

  const handleDisconnect = () => {
    if (confirm('SmartThings 연결을 해제하시겠습니까?')) {
      disconnectMutation.mutate();
    }
  };

  const isConnected = status?.connected ?? false;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Smartphone className="h-5 w-5" />
          <CardTitle>SmartThings 연동</CardTitle>
        </div>
        <CardDescription>
          Samsung SmartThings Find API를 통해 기기 위치를 자동으로 수신합니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">
            상태 확인 중...
          </div>
        ) : isConnected ? (
          <>
            <div className="flex items-start gap-3 p-4 rounded-lg border bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
              <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  SmartThings 계정이 연결되어 있습니다.
                </p>
                {status.expiresAt && (
                  <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                    토큰 만료: {new Date(status.expiresAt).toLocaleString('ko-KR')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleSync}
                disabled={syncMutation.isPending}
                variant="outline"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
                {syncMutation.isPending ? '동기화 중...' : '지금 동기화'}
              </Button>
              <Button
                onClick={handleDisconnect}
                disabled={disconnectMutation.isPending}
                variant="destructive"
              >
                <XCircle className="h-4 w-4 mr-2" />
                연결 해제
              </Button>
            </div>

            <div className="text-sm text-muted-foreground space-y-1">
              <p>• 기기 위치는 30초마다 자동으로 동기화됩니다.</p>
              <p>• 수동 동기화 버튼을 눌러 즉시 동기화할 수 있습니다.</p>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-start gap-3 p-4 rounded-lg border bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800">
              <XCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                  SmartThings 계정이 연결되어 있지 않습니다.
                </p>
              </div>
            </div>

            <Button
              onClick={handleConnect}
              disabled={isConnecting}
              className="w-full"
            >
              <Link2 className="h-4 w-4 mr-2" />
              {isConnecting ? '연결 중...' : 'SmartThings 연결'}
            </Button>

            <div className="text-sm text-muted-foreground space-y-2">
              <p className="font-medium">연동 후 제공되는 기능:</p>
              <ul className="list-disc list-inside space-y-1 ml-2">
                <li>갤럭시 스마트 태그2 위치 자동 수신</li>
                <li>갤럭시 워치 위치 자동 수신</li>
                <li>기기 배터리 상태 자동 업데이트</li>
                <li>실시간 위치 추적</li>
              </ul>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

