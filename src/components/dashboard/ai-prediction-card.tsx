'use client';

import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, TrendingUp, Activity, CheckCircle2, XCircle, Wifi, Info } from 'lucide-react';
import { calculateRiskFromHistory, type AIPredictionResponse } from '@/lib/ai/api';
import { toUserFriendlyError } from '@/lib/utils/error-handler';
import { ErrorDisplay } from '@/components/common/error-display';
import type { LocationLog } from '@/lib/location/types';
import { getPriorityColor } from '@/lib/design-system/color-constants';
import { AIPredictionDetailsDialog } from './ai-prediction-details-dialog';

interface AIPredictionCardProps {
  patientId: string | null;
  locationHistory: LocationLog[];
}

const getRiskLevelColor = (level: string) => {
  switch (level) {
    case 'low':
      return getPriorityColor('low', 'bg');
    case 'medium':
      return getPriorityColor('medium', 'bg');
    case 'high':
      return getPriorityColor('high', 'bg');
    case 'critical':
      return getPriorityColor('critical', 'bg');
    default:
      return 'bg-gray-500';
  }
};

const getRiskLevelText = (level: string) => {
  switch (level) {
    case 'low':
      return '낮음';
    case 'medium':
      return '보통';
    case 'high':
      return '높음';
    case 'critical':
      return '위험';
    default:
      return '알 수 없음';
  }
};

export function AIPredictionCard({ patientId, locationHistory }: AIPredictionCardProps) {
  const [microserviceStatus, setMicroserviceStatus] = useState<{
    redis: 'connected' | 'disconnected' | 'checking';
    aiService: 'healthy' | 'unhealthy' | 'unreachable' | 'checking';
  }>({
    redis: 'checking',
    aiService: 'checking',
  });

  // 마이크로 서비스 상태 확인
  useEffect(() => {
    const checkStatus = async () => {
      try {
        const response = await fetch('/api/microservices/status');
        if (response.ok) {
          const data = await response.json();
          setMicroserviceStatus({
            redis: data.services?.redis?.status === 'connected' ? 'connected' : 'disconnected',
            aiService: data.services?.aiService?.status || 'unreachable',
          });
        }
      } catch (error) {
        console.error('[AI Prediction Card] 상태 확인 실패:', error);
        setMicroserviceStatus({
          redis: 'disconnected',
          aiService: 'unreachable',
        });
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 30000); // 30초마다 확인
    return () => clearInterval(interval);
  }, []);

  // locationHistory의 마지막 항목의 timestamp를 queryKey에 포함하여 데이터 변경 감지
  const lastLocationTimestamp = locationHistory.length > 0 
    ? (locationHistory[locationHistory.length - 1].timestamp instanceof Date
        ? locationHistory[locationHistory.length - 1].timestamp.getTime()
        : new Date(locationHistory[locationHistory.length - 1].timestamp).getTime())
    : null;
  
  const lastLocationId = locationHistory.length > 0 
    ? locationHistory[locationHistory.length - 1].id 
    : null;

  const { data, isLoading, error } = useQuery<AIPredictionResponse>({
    queryKey: ['ai-prediction', patientId, locationHistory.length, lastLocationId, lastLocationTimestamp],
    queryFn: () => {
      if (!patientId || locationHistory.length === 0) {
        throw new Error('환자 ID 또는 위치 이력이 없습니다');
      }
      return calculateRiskFromHistory(patientId, locationHistory);
    },
    enabled: !!patientId && locationHistory.length > 0,
    refetchInterval: 10000, // 10초마다 갱신 (더 자주 업데이트)
    staleTime: 0, // 데이터를 즉시 stale로 표시하여 항상 최신 데이터 가져오기
    cacheTime: 0, // 캐시를 즉시 삭제하여 항상 최신 데이터 사용
    retry: false, // AI 서비스가 없어도 앱이 정상 작동하도록 재시도 비활성화
    retryOnMount: false,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI 위험도 분석</CardTitle>
          <CardDescription>위험 점수를 계산하는 중...</CardDescription>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    // AI 서비스 연결 실패는 선택 기능이므로 특별 처리
    const isAIServiceError = error instanceof Error && (
      error.message.includes('연결할 수 없습니다') ||
      error.message.includes('ERR_CONNECTION_REFUSED') ||
      error.message.includes('connection refused')
    );

    if (isAIServiceError) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>AI 위험도 분석</CardTitle>
            <CardDescription>데이터를 불러올 수 없습니다</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-muted-foreground">
              <AlertTriangle className="h-4 w-4" />
              <p className="text-sm">
                AI 서비스가 실행되지 않았습니다. (선택 기능)
              </p>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              AI 서비스는 선택 기능입니다. 서비스 없이도 앱의 다른 기능은 정상 작동합니다.
            </p>
          </CardContent>
        </Card>
      );
    }

    // 일반 오류는 사용자 친화적인 메시지로 변환
    const userFriendlyError = toUserFriendlyError(error || new Error('위험도 분석 실패'));
    
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI 위험도 분석</CardTitle>
          <CardDescription>데이터를 불러올 수 없습니다</CardDescription>
        </CardHeader>
        <CardContent>
          <ErrorDisplay
            error={userFriendlyError}
            onRetry={() => window.location.reload()}
            showSolution={true}
          />
        </CardContent>
      </Card>
    );
  }

  const riskScore = data.prediction?.riskScore || 0;
  const riskLevel = data.prediction?.riskLevel || 'low';
  const isAnomaly = data.prediction?.isAnomaly || false;
  const riskPercentage = Math.round(riskScore * 100);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              AI 위험도 분석
            </CardTitle>
            <CardDescription>실시간 배회 패턴 분석 결과</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className={
                microserviceStatus.redis === 'connected'
                  ? 'bg-green-50 text-green-700 border-green-200'
                  : 'bg-red-50 text-red-700 border-red-200'
              }
            >
              {microserviceStatus.redis === 'connected' ? (
                <CheckCircle2 className="h-3 w-3 mr-1" />
              ) : (
                <XCircle className="h-3 w-3 mr-1" />
              )}
              Redis
            </Badge>
            <Badge
              variant="outline"
              className={
                microserviceStatus.aiService === 'healthy'
                  ? 'bg-green-50 text-green-700 border-green-200'
                  : microserviceStatus.aiService === 'unreachable'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-yellow-50 text-yellow-700 border-yellow-200'
              }
            >
              {microserviceStatus.aiService === 'healthy' ? (
                <CheckCircle2 className="h-3 w-3 mr-1" />
              ) : (
                <XCircle className="h-3 w-3 mr-1" />
              )}
              AI 서비스
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-2xl font-bold">{riskPercentage}%</p>
            <p className="text-sm text-muted-foreground">위험 점수</p>
          </div>
          <Badge
            variant="outline"
            className={`${getRiskLevelColor(riskLevel)} text-white border-0`}
          >
            {getRiskLevelText(riskLevel)}
          </Badge>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">이상 패턴 감지</span>
            <Badge variant={isAnomaly ? 'destructive' : 'secondary'}>
              {isAnomaly ? '감지됨' : '정상'}
            </Badge>
          </div>

          {/* 위험 점수 구성 요소 표시 */}
          {data.prediction?.details && (
            <div className="p-3 bg-muted rounded-lg space-y-2 text-xs">
              <p className="font-medium text-sm mb-2">위험 점수 구성 요소:</p>
              
              {/* LSTM 패턴 확률 */}
              {data.prediction.details.lstm && (
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">LSTM 패턴 분석 (가중치 40%)</span>
                    <span className="font-medium">
                      비정상: {Math.round(data.prediction.details.lstm.patternProb.anomaly * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-purple-600 h-1.5 rounded-full"
                      style={{ width: `${data.prediction.details.lstm.patternProb.anomaly * 100}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    기여도: {Math.round(data.prediction.details.lstm.patternProb.anomaly * 0.4 * 100)}%
                  </div>
                </div>
              )}

              {/* 위치 오차 */}
              {data.prediction.details.lstm && (
                <div className="space-y-1 pt-2 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">위치 예측 오차 (가중치 30%)</span>
                    <div className="flex items-center gap-2">
                      {data.prediction.details.lstm.originalLocationError !== undefined && 
                       data.prediction.details.lstm.originalLocationError !== data.prediction.details.lstm.locationError && (
                        <span className="text-xs text-muted-foreground">
                          (원본: {Math.round(data.prediction.details.lstm.originalLocationError)}m)
                        </span>
                      )}
                      <span className="font-medium">
                        {Math.round(data.prediction.details.lstm.locationError)}m
                      </span>
                    </div>
                  </div>
                  {data.prediction.details.lstm.modelStatus && (
                    <div className="text-xs text-muted-foreground mb-1">
                      모델 상태: {data.prediction.details.lstm.modelStatus === 'trained' ? '✅ 학습됨' : '⚠️ 학습 안됨'}
                    </div>
                  )}
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full"
                      style={{ 
                        width: `${Math.min((data.prediction.details.lstm.locationError / 1000) * 100, 100)}%` 
                      }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    정규화: {Math.min((data.prediction.details.lstm.locationError / 1000) * 100, 100).toFixed(1)}% 
                    (기여도: {Math.round(Math.min(data.prediction.details.lstm.locationError / 1000, 1) * 0.3 * 100)}%)
                  </div>
                </div>
              )}

              {/* Isolation Forest 점수 */}
              {data.prediction.details.isolationForest && (
                <div className="space-y-1 pt-2 border-t">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Isolation Forest 이상 점수 (가중치 30%)</span>
                    <span className="font-medium">
                      {Math.round(data.prediction.details.isolationForest.anomalyScore * 100)}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5">
                    <div
                      className="bg-orange-600 h-1.5 rounded-full"
                      style={{ width: `${data.prediction.details.isolationForest.anomalyScore * 100}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground">
                    기여도: {Math.round(data.prediction.details.isolationForest.anomalyScore * 0.3 * 100)}%
                  </div>
                </div>
              )}
            </div>
          )}

          {data.prediction?.details?.lstm?.nextLocationPrediction && (
            <div className="text-sm text-muted-foreground">
              <TrendingUp className="h-4 w-4 inline mr-1" />
              예상 다음 위치: {data.prediction.details.lstm.nextLocationPrediction.latitude.toFixed(6)},{' '}
              {data.prediction.details.lstm.nextLocationPrediction.longitude.toFixed(6)}
            </div>
          )}
          {data.prediction?.recommendation && (
            <div className="text-sm text-muted-foreground border-t pt-2 mt-2">
              <p className="font-medium">{data.prediction.recommendation.action}</p>
              <p className="text-xs">{data.prediction.recommendation.message}</p>
            </div>
          )}
        </div>

        <div className="w-full bg-muted rounded-full h-2">
          <div
            className={`h-2 rounded-full transition-all ${getRiskLevelColor(riskLevel)}`}
            style={{ width: `${riskPercentage}%` }}
          />
        </div>

        {/* 상세 정보 버튼 */}
        <div className="flex justify-end pt-2 border-t">
          <AIPredictionDetailsDialog 
            patientId={patientId} 
            riskScore={riskScore}
            predictionData={data.prediction}
          >
            <Button variant="ghost" size="sm" className="text-xs">
              <Info className="h-3 w-3 mr-1" />
              위험 점수 계산 원인 보기
            </Button>
          </AIPredictionDetailsDialog>
        </div>
      </CardContent>
    </Card>
  );
}

