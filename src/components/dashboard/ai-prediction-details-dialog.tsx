"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, AlertTriangle, TrendingUp, Activity } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface AIPredictionDetailsDialogProps {
  patientId: string | null;
  riskScore: number;
  predictionData?: {
    details?: {
      lstm?: {
        patternProb: { normal: number; anomaly: number };
        locationError: number;
        originalLocationError?: number;
        nextLocationPrediction?: { latitude: number; longitude: number };
        modelStatus?: 'trained' | 'untrained' | 'unknown';
      };
      isolationForest?: {
        anomalyScore: number;
        isAnomaly: boolean;
      };
    };
  };
  children?: React.ReactNode;
}

export function AIPredictionDetailsDialog({
  patientId,
  riskScore,
  predictionData,
  children,
}: AIPredictionDetailsDialogProps) {
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["ai-prediction-details", patientId],
    queryFn: async () => {
      const response = await fetch(
        `/api/microservices/ai-prediction-details?patientId=${patientId}`
      );
      if (!response.ok) throw new Error("상세 정보를 불러올 수 없습니다");
      return response.json();
    },
    enabled: open && !!patientId,
  });

  const { data: analysisData } = useQuery({
    queryKey: ["ai-prediction-analysis", patientId],
    queryFn: async () => {
      const response = await fetch(
        `/api/microservices/ai-prediction-analysis?patientId=${patientId}`
      );
      if (!response.ok) throw new Error("분석 정보를 불러올 수 없습니다");
      return response.json();
    },
    enabled: open && !!patientId,
  });

  const riskPercentage = Math.round(riskScore * 100);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children ? (
          children
        ) : (
          <Button variant="outline" size="sm">
            <Info className="h-4 w-4 mr-2" />
            상세 정보
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            AI 위험도 분석 상세 정보
          </DialogTitle>
          <DialogDescription>
            위험 점수 {riskPercentage}%가 계산된 이유와 분석 과정
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="text-center py-8">로딩 중...</div>
        ) : (
          <div className="space-y-4">
            {/* 데이터 소스 확인 */}
            {analysisData?.analysis?.dataSource && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">데이터 소스 확인</CardTitle>
                  <CardDescription>
                    위험도 분석이 외부 위치 데이터로부터 계산되는지 확인
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    {analysisData.analysis.dataSource.usesExternalData ? (
                      <Badge variant="default" className="bg-green-600">
                        외부 데이터 사용 중
                      </Badge>
                    ) : (
                      <Badge variant="destructive">외부 데이터 미사용</Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {analysisData.analysis.dataSource.description}
                  </p>
                  <div className="space-y-1 text-sm">
                    <p className="font-medium">데이터 흐름:</p>
                    <ol className="list-decimal list-inside space-y-1 text-muted-foreground ml-2">
                      {analysisData.analysis.dataSource.dataFlow.map((step: string, index: number) => (
                        <li key={index}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 각 항목별 상세 분석 */}
            {analysisData?.analysis?.componentAnalysis && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">각 항목별 값 분석</CardTitle>
                  <CardDescription>
                    왜 이런 값이 나오는지 상세 설명
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* LSTM 패턴 분석 */}
                  {analysisData.analysis.componentAnalysis.lstmPattern && (
                    <div className="p-3 border rounded-lg space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">1. LSTM 패턴 분석 (100% 비정상)</span>
                        <Badge variant="destructive">높음</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {analysisData.analysis.componentAnalysis.lstmPattern.reason}
                      </p>
                      <div className="space-y-1 text-xs">
                        <p className="font-medium">상세 설명:</p>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                          {analysisData.analysis.componentAnalysis.lstmPattern.detailedExplanation.map(
                            (explanation: string, index: number) => (
                              <li key={index}>{explanation}</li>
                            )
                          )}
                        </ul>
                      </div>
                      <div className="p-2 bg-yellow-50 dark:bg-yellow-950/20 rounded border border-yellow-200 dark:border-yellow-900">
                        <p className="text-xs font-medium text-yellow-900 dark:text-yellow-100">
                          영향: {analysisData.analysis.componentAnalysis.lstmPattern.impact}
                        </p>
                        <p className="text-xs text-yellow-800 dark:text-yellow-200 mt-1">
                          해결 방법:
                        </p>
                        <ul className="list-disc list-inside text-xs text-yellow-700 dark:text-yellow-300 mt-1 ml-2">
                          {analysisData.analysis.componentAnalysis.lstmPattern.solution.map(
                            (solution: string, index: number) => (
                              <li key={index}>{solution}</li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* 위치 오차 */}
                  {analysisData.analysis.componentAnalysis.locationError && (
                    <div className="p-3 border rounded-lg space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">2. 위치 예측 오차 (123172m)</span>
                        <Badge variant="destructive">매우 높음</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {analysisData.analysis.componentAnalysis.locationError.reason}
                      </p>
                      <div className="space-y-1 text-xs">
                        <p className="font-medium">상세 설명:</p>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                          {analysisData.analysis.componentAnalysis.locationError.detailedExplanation.map(
                            (explanation: string, index: number) => (
                              <li key={index}>{explanation}</li>
                            )
                          )}
                        </ul>
                      </div>
                      <div className="p-2 bg-red-50 dark:bg-red-950/20 rounded border border-red-200 dark:border-red-900">
                        <p className="text-xs font-medium text-red-900 dark:text-red-100">
                          영향: {analysisData.analysis.componentAnalysis.locationError.impact}
                        </p>
                        <p className="text-xs text-red-800 dark:text-red-200 mt-1">
                          해결 방법:
                        </p>
                        <ul className="list-disc list-inside text-xs text-red-700 dark:text-red-300 mt-1 ml-2">
                          {analysisData.analysis.componentAnalysis.locationError.solution.map(
                            (solution: string, index: number) => (
                              <li key={index}>{solution}</li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Isolation Forest */}
                  {analysisData.analysis.componentAnalysis.isolationForest && (
                    <div className="p-3 border rounded-lg space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">3. Isolation Forest 이상 점수 (59%)</span>
                        <Badge variant="secondary">중간</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {analysisData.analysis.componentAnalysis.isolationForest.reason}
                      </p>
                      <div className="space-y-1 text-xs">
                        <p className="font-medium">상세 설명:</p>
                        <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                          {analysisData.analysis.componentAnalysis.isolationForest.detailedExplanation.map(
                            (explanation: string, index: number) => (
                              <li key={index}>{explanation}</li>
                            )
                          )}
                        </ul>
                      </div>
                      <div className="p-2 bg-orange-50 dark:bg-orange-950/20 rounded border border-orange-200 dark:border-orange-900">
                        <p className="text-xs font-medium text-orange-900 dark:text-orange-100">
                          영향: {analysisData.analysis.componentAnalysis.isolationForest.impact}
                        </p>
                        <p className="text-xs text-orange-800 dark:text-orange-200 mt-1">
                          해결 방법:
                        </p>
                        <ul className="list-disc list-inside text-xs text-orange-700 dark:text-orange-300 mt-1 ml-2">
                          {analysisData.analysis.componentAnalysis.isolationForest.solution.map(
                            (solution: string, index: number) => (
                              <li key={index}>{solution}</li>
                            )
                          )}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* 최종 위험 점수 계산 */}
                  {analysisData.analysis.totalRiskScore && (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="font-medium mb-2">최종 위험 점수 계산:</p>
                      <p className="text-sm font-mono mb-2">
                        {analysisData.analysis.totalRiskScore.calculation}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {analysisData.analysis.totalRiskScore.explanation}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* 권장 조치 */}
            {analysisData?.analysis?.recommendations && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">개선 권장 사항</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <p className="font-medium text-sm mb-2">즉시 조치:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-2">
                      {analysisData.analysis.recommendations.immediate.map(
                        (action: string, index: number) => (
                          <li key={index}>{action}</li>
                        )
                      )}
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-sm mb-2">장기 개선:</p>
                    <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground ml-2">
                      {analysisData.analysis.recommendations.longTerm.map(
                        (action: string, index: number) => (
                          <li key={index}>{action}</li>
                        )
                      )}
                    </ul>
                  </div>
                </CardContent>
              </Card>
            )}
            {/* 실제 계산 값 표시 */}
            {predictionData?.details && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">실제 계산 값</CardTitle>
                  <CardDescription>현재 위험 점수 {Math.round(riskScore * 100)}%를 계산하는데 사용된 실제 값들</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* LSTM 패턴 확률 */}
                  {predictionData.details.lstm && (
                    <div className="p-3 border rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">LSTM 패턴 분석 (가중치 40%)</span>
                        <Badge variant="outline">비정상 확률: {Math.round(predictionData.details.lstm.patternProb.anomaly * 100)}%</Badge>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">정상 패턴 확률</span>
                          <span>{Math.round(predictionData.details.lstm.patternProb.normal * 100)}%</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">비정상 패턴 확률</span>
                          <span className="font-medium text-red-600">
                            {Math.round(predictionData.details.lstm.patternProb.anomaly * 100)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-purple-600 h-2 rounded-full"
                            style={{ width: `${predictionData.details.lstm.patternProb.anomaly * 100}%` }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          기여도: {Math.round(predictionData.details.lstm.patternProb.anomaly * 0.4 * 100)}%
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 위치 오차 */}
                  {predictionData.details.lstm && (
                    <div className="p-3 border rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">위치 예측 오차 (가중치 30%)</span>
                        <Badge variant="outline">{Math.round(predictionData.details.lstm.locationError)}m</Badge>
                      </div>
                      {predictionData.details.lstm.modelStatus && (
                        <div className="mb-2 p-2 bg-muted rounded text-xs">
                          <span className="font-medium">모델 상태: </span>
                          <Badge variant={predictionData.details.lstm.modelStatus === 'trained' ? 'default' : 'destructive'}>
                            {predictionData.details.lstm.modelStatus === 'trained' ? '✅ 학습됨' : '⚠️ 학습 안됨'}
                          </Badge>
                        </div>
                      )}
                      <div className="space-y-2">
                        {predictionData.details.lstm.originalLocationError !== undefined && 
                         predictionData.details.lstm.originalLocationError !== predictionData.details.lstm.locationError && (
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">원본 위치 오차 (제한 전)</span>
                            <span className="font-medium text-orange-600">
                              {Math.round(predictionData.details.lstm.originalLocationError)}m
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">사용된 위치 오차 (제한 후)</span>
                          <span className="font-medium">
                            {Math.round(predictionData.details.lstm.locationError)}m
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">정규화된 오차</span>
                          <span className="font-medium">
                            {Math.min((predictionData.details.lstm.locationError / 1000) * 100, 100).toFixed(1)}%
                            (최대 1000m 기준)
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{ 
                              width: `${Math.min((predictionData.details.lstm.locationError / 1000) * 100, 100)}%` 
                            }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          기여도: {Math.round(Math.min(predictionData.details.lstm.locationError / 1000, 1) * 0.3 * 100)}%
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Isolation Forest 점수 */}
                  {predictionData.details.isolationForest && (
                    <div className="p-3 border rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium">Isolation Forest 이상 점수 (가중치 30%)</span>
                        <Badge variant={predictionData.details.isolationForest.isAnomaly ? "destructive" : "outline"}>
                          {Math.round(predictionData.details.isolationForest.anomalyScore * 100)}%
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">이상 점수</span>
                          <span className="font-medium">
                            {Math.round(predictionData.details.isolationForest.anomalyScore * 100)}%
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">이상 여부</span>
                          <Badge variant={predictionData.details.isolationForest.isAnomaly ? "destructive" : "secondary"}>
                            {predictionData.details.isolationForest.isAnomaly ? "이상 감지" : "정상"}
                          </Badge>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-orange-600 h-2 rounded-full"
                            style={{ width: `${predictionData.details.isolationForest.anomalyScore * 100}%` }}
                          />
                        </div>
                        <div className="text-xs text-muted-foreground">
                          기여도: {Math.round(predictionData.details.isolationForest.anomalyScore * 0.3 * 100)}%
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 최종 계산 */}
                  <div className="p-3 bg-muted rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">최종 위험 점수 계산</span>
                      <span className="text-2xl font-bold">{Math.round(riskScore * 100)}%</span>
                    </div>
                    <div className="text-sm space-y-1 font-mono">
                      {predictionData.details.lstm && (
                        <div>
                          LSTM 기여: {Math.round(predictionData.details.lstm.patternProb.anomaly * 0.4 * 100)}% + 
                          위치 오차 기여: {Math.round(Math.min(predictionData.details.lstm.locationError / 1000, 1) * 0.3 * 100)}%
                          {predictionData.details.isolationForest && (
                            <> + Isolation Forest 기여: {Math.round(predictionData.details.isolationForest.anomalyScore * 0.3 * 100)}%</>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 위험 점수 계산 공식 */}
            {data?.explanation && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">위험 점수 계산 공식</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 bg-muted rounded-lg font-mono text-sm">
                    {data.explanation.calculation.formula}
                  </div>
                  <div className="space-y-2">
                    {Object.entries(data.explanation.calculation.components).map(
                      ([key, component]: [string, any]) => (
                        <div key={key} className="flex items-start justify-between p-2 border rounded">
                          <div className="flex-1">
                            <p className="font-medium">{key}</p>
                            <p className="text-sm text-muted-foreground">
                              {component.description}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              일반 범위: {component.typicalRange}
                            </p>
                          </div>
                          <Badge variant="outline" className="ml-2">
                            가중치: {component.weight}
                          </Badge>
                        </div>
                      )
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 위험 점수 원인 분석 */}
            {data?.explanation && (
              <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  위험 점수 {riskPercentage}%의 원인
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {data.explanation.why88Percent.possibleReasons.map(
                    (reason: any, index: number) => (
                      <div key={index} className="p-3 border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
                        <p className="font-medium text-yellow-900 dark:text-yellow-100">
                          {reason.reason}
                        </p>
                        <p className="text-sm text-yellow-800 dark:text-yellow-200 mt-1">
                          {reason.description}
                        </p>
                        <p className="text-xs text-yellow-700 dark:text-yellow-300 mt-2">
                          영향: {reason.impact}
                        </p>
                      </div>
                    )
                  )}
                </div>
                <div className="mt-4 p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-2">위험 등급 기준:</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {Object.entries(data.explanation.why88Percent.threshold).map(
                      ([level, threshold]: [string, any]) => (
                        <div key={level} className="flex justify-between">
                          <span className="capitalize">{level}:</span>
                          <span className="font-mono">{threshold}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {/* 권장 조치 */}
            {data?.explanation && (
              <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-red-600" />
                  권장 조치
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="font-medium text-red-600 dark:text-red-400 mb-2">
                    즉시 조치 사항:
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    {data.explanation.recommendations.immediate.map(
                      (action: string, index: number) => (
                        <li key={index}>{action}</li>
                      )
                    )}
                  </ul>
                </div>
                <div>
                  <p className="font-medium mb-2">추가 조사 사항:</p>
                  <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                    {data.explanation.recommendations.investigation.map(
                      (action: string, index: number) => (
                        <li key={index}>{action}</li>
                      )
                    )}
                  </ul>
                </div>
              </CardContent>
            </Card>
            )}
          </div>
        )}
        
        {!data?.explanation && !predictionData?.details && (
          <div className="text-center py-8 text-muted-foreground">
            상세 정보를 불러올 수 없습니다
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

