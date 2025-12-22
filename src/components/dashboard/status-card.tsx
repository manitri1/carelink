'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Battery, Clock, AlertCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import type { LocationLog } from '@/lib/location/types';

interface StatusCardProps {
  location?: LocationLog | null;
  batteryLevel?: number;
  alertCount?: number;
}

export function StatusCard({ location, batteryLevel, alertCount = 0 }: StatusCardProps) {
  const getLocationText = () => {
    if (!location) return '위치 정보 없음';
    return `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
  };

  const getLastUpdate = () => {
    if (!location) return '업데이트 없음';
    return formatDistanceToNow(new Date(location.timestamp), {
      addSuffix: true,
      locale: ko,
    });
  };

  const getBatteryStatus = () => {
    if (batteryLevel === undefined) return '정보 없음';
    if (batteryLevel > 50) return '정상 작동 중';
    if (batteryLevel > 20) return '배터리 부족';
    return '배터리 교체 필요';
  };

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">현재 위치</CardTitle>
          <MapPin className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold truncate" aria-label={`현재 위치: ${getLocationText()}`}>
            {getLocationText()}
          </div>
          <p className="text-xs text-muted-foreground" aria-label={`마지막 업데이트: ${getLastUpdate()}`}>
            {getLastUpdate()}
          </p>
        </CardContent>
      </Card>

      <Card role="region" aria-label="배터리 상태 정보">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">배터리 잔량</CardTitle>
          <Battery className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div 
            className="text-2xl font-bold"
            aria-label={`배터리 잔량: ${batteryLevel !== undefined ? `${batteryLevel}퍼센트` : '정보 없음'}, 상태: ${getBatteryStatus()}`}
          >
            {batteryLevel !== undefined ? `${batteryLevel}%` : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">{getBatteryStatus()}</p>
        </CardContent>
      </Card>

      <Card role="region" aria-label="마지막 업데이트 정보">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">마지막 업데이트</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        </CardHeader>
        <CardContent>
          <div 
            className="text-2xl font-bold"
            aria-label={`마지막 업데이트: ${location
              ? formatDistanceToNow(new Date(location.timestamp), {
                  addSuffix: false,
                  locale: ko,
                })
              : '정보 없음'}`}
          >
            {location
              ? formatDistanceToNow(new Date(location.timestamp), {
                  addSuffix: false,
                  locale: ko,
                })
              : 'N/A'}
          </div>
          <p className="text-xs text-muted-foreground">
            {location
              ? new Date(location.timestamp).toLocaleString('ko-KR')
              : '업데이트 없음'}
          </p>
        </CardContent>
      </Card>

      <Card role="region" aria-label="경보 정보">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">경보</CardTitle>
          <AlertCircle 
            className={cn(
              "h-4 w-4",
              alertCount > 0 ? "text-destructive" : "text-muted-foreground"
            )} 
            aria-hidden="true"
          />
        </CardHeader>
        <CardContent>
          <div 
            className={cn(
              "text-2xl font-bold",
              alertCount > 0 && "text-destructive"
            )}
            aria-label={`오늘 발생한 경보: ${alertCount}개`}
            aria-live="polite"
          >
            {alertCount}
          </div>
          <p className="text-xs text-muted-foreground">오늘 발생한 경보</p>
        </CardContent>
      </Card>
    </div>
  );
}

