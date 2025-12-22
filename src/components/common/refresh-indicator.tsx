'use client';

import { RefreshCw, Clock, Wifi, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

interface RefreshIndicatorProps {
  lastUpdated?: Date | null;
  isRefreshing?: boolean;
  onRefresh?: () => void;
  autoRefreshInterval?: number; // 초 단위
  className?: string;
  showBadge?: boolean;
}

export function RefreshIndicator({
  lastUpdated,
  isRefreshing = false,
  onRefresh,
  autoRefreshInterval,
  className,
  showBadge = true,
}: RefreshIndicatorProps) {
  const [isOnline, setIsOnline] = useState(true);
  const [timeAgo, setTimeAgo] = useState<string>('');

  useEffect(() => {
    // 온라인/오프라인 상태 감지
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!lastUpdated) {
      setTimeAgo('업데이트 없음');
      return;
    }

    const updateTimeAgo = () => {
      const now = new Date();
      const diff = now.getTime() - lastUpdated.getTime();
      const seconds = Math.floor(diff / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);

      if (seconds < 10) {
        setTimeAgo('방금 전');
      } else if (seconds < 60) {
        setTimeAgo(`${seconds}초 전`);
      } else if (minutes < 60) {
        setTimeAgo(`${minutes}분 전`);
      } else if (hours < 24) {
        setTimeAgo(`${hours}시간 전`);
      } else {
        const days = Math.floor(hours / 24);
        setTimeAgo(`${days}일 전`);
      }
    };

    updateTimeAgo();
    const interval = setInterval(updateTimeAgo, 1000);

    return () => clearInterval(interval);
  }, [lastUpdated]);

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('ko-KR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(date);
  };

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {!isOnline && (
        <Badge variant="destructive" className="text-xs">
          <WifiOff className="h-3 w-3 mr-1" />
          오프라인
        </Badge>
      )}
      
      {showBadge && autoRefreshInterval && (
        <Badge variant="secondary" className="text-xs">
          <Wifi className="h-3 w-3 mr-1" />
          실시간 업데이트 중
        </Badge>
      )}

      {lastUpdated && (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>마지막 업데이트: {timeAgo}</span>
          {lastUpdated && (
            <span className="text-muted-foreground/70">
              ({formatTime(lastUpdated)})
            </span>
          )}
        </div>
      )}

      {onRefresh && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing || !isOnline}
          className="h-7 px-2"
        >
          <RefreshCw
            className={cn('h-3 w-3', isRefreshing && 'animate-spin')}
          />
          <span className="ml-1 text-xs">새로고침</span>
        </Button>
      )}
    </div>
  );
}

