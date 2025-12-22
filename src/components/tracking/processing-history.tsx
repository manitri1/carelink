'use client';

import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
// import { ScrollArea } from '@/components/ui/scroll-area';

export interface ProcessingHistoryItem {
  id: string;
  timestamp: Date;
  deviceId: string;
  location?: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    speed?: number;
    altitude?: number;
  };
  steps: {
    step: string;
    status: 'pending' | 'processing' | 'completed' | 'error';
    duration?: number;
    error?: string;
  }[];
  result: {
    broadcasted: boolean;
    saved: boolean;
    locationLogId?: string;
    error?: string;
  };
  totalDuration?: number;
}

interface ProcessingHistoryProps {
  history: ProcessingHistoryItem[];
  maxItems?: number;
  className?: string;
}

export function ProcessingHistory({ history, maxItems = 10, className }: ProcessingHistoryProps) {
  const displayHistory = history.slice(0, maxItems);

  const getStatusIcon = (item: ProcessingHistoryItem) => {
    if (item.result.error) {
      return <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />;
    }
    if (item.result.saved && item.result.broadcasted) {
      return <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />;
    }
    if (item.result.broadcasted) {
      return <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />;
    }
    return <AlertCircle className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />;
  };

  const getStatusText = (item: ProcessingHistoryItem): string => {
    if (item.result.error) {
      return '실패';
    }
    if (item.result.saved && item.result.broadcasted) {
      return '완료 (저장됨)';
    }
    if (item.result.broadcasted) {
      return '완료 (실시간만)';
    }
    return '부분 완료';
  };

  const getStatusVariant = (item: ProcessingHistoryItem): 'default' | 'secondary' | 'destructive' => {
    if (item.result.error) {
      return 'destructive';
    }
    if (item.result.saved && item.result.broadcasted) {
      return 'default';
    }
    return 'secondary';
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">최근 처리 이력</CardTitle>
        <CardDescription>최근 {maxItems}개의 위치 데이터 처리 기록</CardDescription>
      </CardHeader>
      <CardContent>
        {displayHistory.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">처리 이력이 없습니다</p>
          </div>
        ) : (
          <div className="h-[400px] overflow-y-auto">
            <div className="space-y-3 pr-2">
              {displayHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(item)}
                      <div>
                        <div className="text-sm font-medium">{item.deviceId}</div>
                        <div className="text-xs text-muted-foreground space-y-0.5">
                          <div>
                            수신 시간: {item.timestamp.toLocaleString('ko-KR', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </div>
                          <div>
                            ({formatDistanceToNow(item.timestamp, {
                              addSuffix: true,
                              locale: ko,
                            })})
                          </div>
                        </div>
                      </div>
                    </div>
                    <Badge variant={getStatusVariant(item)} className="text-xs">
                      {getStatusText(item)}
                    </Badge>
                  </div>

                  <div className="space-y-1 text-xs">
                    {/* 위치 데이터 표시 */}
                    {item.location && item.location.latitude != null && item.location.longitude != null && (
                      <div className="p-2 bg-muted/50 rounded border space-y-1">
                        <div className="font-medium text-xs">위치 데이터</div>
                        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                          <div>
                            <span className="font-medium">위도:</span> {item.location.latitude.toFixed(6)}
                          </div>
                          <div>
                            <span className="font-medium">경도:</span> {item.location.longitude.toFixed(6)}
                          </div>
                          {item.location.accuracy != null && (
                            <div>
                              <span className="font-medium">정확도:</span> {item.location.accuracy.toFixed(1)}m
                            </div>
                          )}
                          {item.location.speed != null && (
                            <div>
                              <span className="font-medium">속도:</span> {item.location.speed.toFixed(1)} m/s
                            </div>
                          )}
                          {item.location.altitude != null && (
                            <div>
                              <span className="font-medium">고도:</span> {item.location.altitude.toFixed(1)}m
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-muted-foreground">
                      <span>단계:</span>
                      <div className="flex gap-1 flex-wrap">
                        {item.steps.map((step, idx) => (
                          <span
                            key={idx}
                            className={`px-1 rounded ${
                              step.status === 'completed'
                                ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                                : step.status === 'error'
                                ? 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                                : step.status === 'processing'
                                ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                                : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                            }`}
                          >
                            {step.step}
                          </span>
                        ))}
                      </div>
                    </div>

                    {item.result.locationLogId && (
                      <div className="text-muted-foreground">
                        위치 로그 ID: <span className="font-mono text-xs">{item.result.locationLogId}</span>
                      </div>
                    )}

                    {item.result.error && (
                      <div className="text-red-600 dark:text-red-400">
                        에러: {item.result.error}
                      </div>
                    )}

                    {item.totalDuration !== undefined && (
                      <div className="text-muted-foreground">
                        처리 시간: {item.totalDuration}ms
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

