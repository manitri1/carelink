'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Clock, Battery, Navigation, Gauge, X, Sparkles } from 'lucide-react';
import type { LocationLog } from '@/lib/location/types';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { getBatteryColor } from '@/lib/design-system/color-constants';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';

interface MarkerInfoCardProps {
  location: LocationLog;
  isCurrent?: boolean;
  onClose?: () => void;
}

export function MarkerInfoCard({ location, isCurrent = false, onClose }: MarkerInfoCardProps) {
  const formatTime = (timestamp: Date) => {
    return new Intl.DateTimeFormat('ko-KR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(timestamp);
  };

  return (
    <Card className="w-full max-w-sm shadow-lg" role="dialog" aria-labelledby="marker-info-title" aria-modal="false">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle id="marker-info-title" className="text-base flex items-center gap-2">
            <MapPin className="h-4 w-4" aria-hidden="true" />
            {isCurrent ? '현재 위치' : '위치 정보'}
          </CardTitle>
                <div className="flex items-center gap-2">
                  {location.isSimulation && (
                    <Badge variant="secondary" className="text-xs bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200" aria-label="시뮬레이션 데이터">
                      <Sparkles className="h-3 w-3 mr-1" />
                      시뮬레이션
                    </Badge>
                  )}
                  {isCurrent && (
                    <Badge variant="default" className="text-xs" aria-label="실시간 위치">
                      실시간
                    </Badge>
                  )}
                  {onClose && (
              <button
                onClick={onClose}
                className="rounded-md p-1 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                aria-label="정보 카드 닫기"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-2">
          <div className="flex items-start gap-2 text-sm">
            <Clock className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-medium" aria-label={`시간: ${formatTime(new Date(location.timestamp))}`}>
                {formatTime(new Date(location.timestamp))}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(location.timestamp), {
                  addSuffix: true,
                  locale: ko,
                })}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 text-sm">
            <Navigation className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-medium">좌표</p>
              <p className="text-xs text-muted-foreground font-mono" aria-label={`위도 ${location.latitude.toFixed(6)}, 경도 ${location.longitude.toFixed(6)}`}>
                {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
              </p>
            </div>
          </div>

          {location.accuracy && (
            <div className="flex items-start gap-2 text-sm">
              <Gauge className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">정확도</p>
                <p className="text-xs text-muted-foreground" aria-label={`정확도 플러스마이너스 ${location.accuracy.toFixed(0)}미터`}>
                  ±{location.accuracy.toFixed(0)}m
                </p>
              </div>
            </div>
          )}

          {location.batteryLevel !== undefined && (
            <div className="flex items-start gap-2 text-sm">
              <Battery className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">배터리</p>
                <div className="flex items-center gap-2 mt-1">
                  <div 
                    className="flex-1 h-2 bg-muted rounded-full overflow-hidden"
                    role="progressbar"
                    aria-valuenow={location.batteryLevel}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`배터리 잔량 ${location.batteryLevel}퍼센트`}
                  >
                    <div
                      className={`h-full transition-all ${
                        location.batteryLevel > 50
                          ? 'bg-green-500'
                          : location.batteryLevel > 20
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                      }`}
                      style={{ width: `${location.batteryLevel}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground min-w-[3rem] text-right">
                    {location.batteryLevel}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {location.speed !== undefined && location.speed > 0 && (
            <div className="flex items-start gap-2 text-sm">
              <Gauge className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">속도</p>
                <p className="text-xs text-muted-foreground" aria-label={`속도 ${(location.speed * 3.6).toFixed(1)} 킬로미터 매 시간`}>
                  {(location.speed * 3.6).toFixed(1)} km/h
                </p>
              </div>
            </div>
          )}

          {location.heading !== undefined && (
            <div className="flex items-start gap-2 text-sm">
              <Navigation className="h-4 w-4 text-muted-foreground mt-0.5" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-medium">방향</p>
                <p className="text-xs text-muted-foreground" aria-label={`방향 ${location.heading.toFixed(0)}도`}>
                  {location.heading.toFixed(0)}°
                </p>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

