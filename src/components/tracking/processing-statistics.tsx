'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, CheckCircle2, XCircle, Clock, Activity } from 'lucide-react';

export interface ProcessingStatistics {
  total: number;
  success: number;
  failed: number;
  averageDuration?: number; // 평균 처리 시간 (ms)
  ratePerMinute?: number; // 최근 1분간 처리율
  lastProcessed?: Date; // 마지막 처리 시간
}

interface ProcessingStatisticsProps {
  stats: ProcessingStatistics;
  className?: string;
}

export function ProcessingStatistics({ stats, className }: ProcessingStatisticsProps) {
  const successRate = stats.total > 0 ? (stats.success / stats.total) * 100 : 0;
  const failureRate = stats.total > 0 ? (stats.failed / stats.total) * 100 : 0;

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">처리 통계</CardTitle>
        <CardDescription>위치 데이터 처리 성능 지표</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Activity className="h-4 w-4" />
              총 처리
            </div>
            <div className="text-2xl font-bold">{stats.total.toLocaleString()}건</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              성공
            </div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {stats.success.toLocaleString()}건
            </div>
            <div className="text-xs text-muted-foreground">
              {successRate.toFixed(1)}%
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
              실패
            </div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {stats.failed.toLocaleString()}건
            </div>
            <div className="text-xs text-muted-foreground">
              {failureRate.toFixed(1)}%
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4" />
              평균 처리 시간
            </div>
            <div className="text-2xl font-bold">
              {stats.averageDuration !== undefined ? `${stats.averageDuration}ms` : '-'}
            </div>
            {stats.ratePerMinute !== undefined && (
              <div className="text-xs text-muted-foreground">
                <TrendingUp className="h-3 w-3 inline mr-1" />
                {stats.ratePerMinute}건/분
              </div>
            )}
          </div>
        </div>

        {stats.lastProcessed && (
          <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
            마지막 처리: {stats.lastProcessed.toLocaleString('ko-KR')}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

