'use client';

import { useState, useEffect } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { startTrainingWithTracking } from '@/features/ml-training/lib/training-client';
import { checkConnection } from '@/features/ml-training/lib/carelink-client';
import { useModelStore } from '@/features/ml-training/store/modelStore';
import { TrainedModelList } from '@/features/ml-training/components/TrainedModelList';
import type { TrainRequest } from '@/features/ml-training/lib/carelink-client';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export default function MLTrainingPage() {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<{
    connected: boolean;
    message: string;
  } | null>(null);
  const [formData, setFormData] = useState({
    modelName: '',
    apiEndpoint: process.env.NEXT_PUBLIC_CARELINK_AI_SERVICE_URL || 'http://localhost:3001',
    apiKey: '',
    epochs: 100,
    batchSize: 32,
    learningRate: 0.001,
    hiddenDim: 128,
    numLayers: 2,
    dropout: 0.2,
    trainRatio: 0.7,
    valRatio: 0.15,
    testRatio: 0.15,
  });
  const [progress, setProgress] = useState<{
    status: string;
    progress: number;
    currentEpoch: number;
    totalEpochs: number;
  } | null>(null);
  const [trainingStartTime, setTrainingStartTime] = useState<number | null>(null);

  // API 연결 상태 확인
  useEffect(() => {
    const checkApiConnection = async () => {
      setIsCheckingConnection(true);
      try {
        const status = await checkConnection(
          formData.apiEndpoint,
          formData.apiKey || undefined
        );
        setConnectionStatus(status);
        
        if (!status.connected) {
          toast({
            title: '연결 실패',
            description: status.message,
            variant: 'destructive',
          });
        }
      } catch (error) {
        setConnectionStatus({
          connected: false,
          message: error instanceof Error ? error.message : '연결 확인 중 오류가 발생했습니다.',
        });
      } finally {
        setIsCheckingConnection(false);
      }
    };

    // API 엔드포인트가 변경되면 연결 상태 확인
    if (formData.apiEndpoint) {
      checkApiConnection();
    }
  }, [formData.apiEndpoint, formData.apiKey]);

  const handleCheckConnection = async () => {
    setIsCheckingConnection(true);
    try {
      const status = await checkConnection(
        formData.apiEndpoint,
        formData.apiKey || undefined
      );
      setConnectionStatus(status);
      
      if (status.connected) {
        toast({
          title: '연결 성공',
          description: status.message,
        });
      } else {
        toast({
          title: '연결 실패',
          description: status.message,
          variant: 'destructive',
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '연결 확인 중 오류가 발생했습니다.';
      setConnectionStatus({
        connected: false,
        message,
      });
      toast({
        title: '연결 확인 실패',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsCheckingConnection(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.modelName) {
      toast({
        title: '오류',
        description: '모델 이름을 입력해주세요.',
        variant: 'destructive',
      });
      return;
    }

    // TODO: 실제 데이터셋을 가져와야 함
    // 현재는 빈 데이터셋으로 요청 (실제 구현 시 데이터셋 선택 기능 필요)
    const request: TrainRequest = {
      modelName: formData.modelName,
      dataset: [], // 실제 데이터셋으로 교체 필요
      epochs: formData.epochs,
      batchSize: formData.batchSize,
      learningRate: formData.learningRate,
      hiddenDim: formData.hiddenDim,
      numLayers: formData.numLayers,
      dropout: formData.dropout,
      trainRatio: formData.trainRatio,
      valRatio: formData.valRatio,
      testRatio: formData.testRatio,
    };

    // 연결 상태 확인
    if (!connectionStatus?.connected) {
      toast({
        title: '연결 확인 필요',
        description: 'Carelink AI Service에 연결할 수 없습니다. 연결 상태를 확인해주세요.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    setProgress(null);
    setTrainingStartTime(Date.now());

    // 학습 시작 시 모델 추가 (상태: running)
    let currentModelId: string | null = null;

    try {
      const { jobId, stopPolling } = await startTrainingWithTracking(
        request,
        formData.apiEndpoint,
        formData.apiKey || undefined,
        {
          interval: 2000,
          onProgress: (progressData) => {
            setProgress({
              status: progressData.status,
              progress: progressData.progress,
              currentEpoch: progressData.currentEpoch,
              totalEpochs: progressData.totalEpochs,
            });
            
            // 학습 중인 모델 상태 업데이트
            if (currentModelId) {
              useModelStore.getState().updateModel(currentModelId, {
                status: 'running',
              });
            }
          },
          onComplete: (result) => {
            setIsLoading(false);
            
            // 학습 시작 시간과 완료 시간 계산
            const startTime = trainingStartTime || Date.now();
            const endTime = Date.now();
            const duration = (endTime - startTime) / 1000 / 60; // 분 단위
            
            // 기존 모델 업데이트 (학습 중인 모델을 완료 상태로 변경)
            if (currentModelId) {
              useModelStore.getState().updateModel(currentModelId, {
                status: 'completed',
                completedAt: new Date().toISOString(),
                duration,
                finalMetrics: result.finalMetrics,
                modelPath: result.modelPath,
              });
            } else {
              // 모델이 없으면 새로 추가 (예외 상황)
              useModelStore.getState().addModel({
                name: formData.modelName,
                version: '1.0.0',
                status: 'completed',
                jobId: result.jobId,
                completedAt: new Date().toISOString(),
                duration,
                hyperparameters: {
                  epochs: formData.epochs,
                  batchSize: formData.batchSize,
                  learningRate: formData.learningRate,
                  hiddenDim: formData.hiddenDim,
                  numLayers: formData.numLayers,
                  dropout: formData.dropout,
                  trainRatio: formData.trainRatio,
                  valRatio: formData.valRatio,
                  testRatio: formData.testRatio,
                },
                finalMetrics: result.finalMetrics,
                modelPath: result.modelPath,
                carelink: {
                  syncStatus: 'local',
                },
              });
            }
            
            toast({
              title: '학습 완료',
              description: `모델 학습이 완료되었습니다. (Job ID: ${result.jobId})`,
            });
            setProgress(null);
            setTrainingStartTime(null);
          },
          onError: (error) => {
            setIsLoading(false);
            
            // 학습 실패 시 모델 상태 업데이트
            if (currentModelId) {
              useModelStore.getState().updateModel(currentModelId, {
                status: 'failed',
              });
            }
            
            toast({
              title: '학습 실패',
              description: error.error,
              variant: 'destructive',
            });
            setProgress(null);
            setTrainingStartTime(null);
          },
        }
      );

      // 학습 시작 성공 시 모델 추가
      currentModelId = useModelStore.getState().addModel({
        name: formData.modelName,
        version: '1.0.0',
        status: 'running',
        jobId,
        hyperparameters: {
          epochs: formData.epochs,
          batchSize: formData.batchSize,
          learningRate: formData.learningRate,
          hiddenDim: formData.hiddenDim,
          numLayers: formData.numLayers,
          dropout: formData.dropout,
          trainRatio: formData.trainRatio,
          valRatio: formData.valRatio,
          testRatio: formData.testRatio,
        },
        carelink: {
          syncStatus: 'local',
        },
      });

      toast({
        title: '학습 시작',
        description: `학습 작업이 시작되었습니다. (Job ID: ${jobId})`,
      });
    } catch (error) {
      setIsLoading(false);
      setProgress(null);
      setTrainingStartTime(null);
      toast({
        title: '오류',
        description: error instanceof Error ? error.message : '학습 시작에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">ML 모델 학습</h1>
          <p className="text-muted-foreground">
            Carelink AI Service를 사용하여 모델을 학습합니다.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* 학습 설정 폼 */}
          <Card>
            <CardHeader>
              <CardTitle>학습 설정</CardTitle>
              <CardDescription>
                모델 학습에 필요한 설정을 입력하세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="modelName">모델 이름</Label>
                  <Input
                    id="modelName"
                    value={formData.modelName}
                    onChange={(e) =>
                      setFormData({ ...formData, modelName: e.target.value })
                    }
                    placeholder="예: Anomaly Detection Model v1.0"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apiEndpoint">API 엔드포인트</Label>
                  <div className="flex gap-2">
                    <Input
                      id="apiEndpoint"
                      value={formData.apiEndpoint}
                      onChange={(e) =>
                        setFormData({ ...formData, apiEndpoint: e.target.value })
                      }
                      placeholder="http://localhost:3001"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleCheckConnection}
                      disabled={isCheckingConnection}
                    >
                      {isCheckingConnection ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        '연결 확인'
                      )}
                    </Button>
                  </div>
                </div>

                {/* 연결 상태 알림 */}
                {connectionStatus && (
                  <Alert
                    variant={connectionStatus.connected ? 'default' : 'destructive'}
                  >
                    {connectionStatus.connected ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <AlertCircle className="h-4 w-4" />
                    )}
                    <AlertTitle>
                      {connectionStatus.connected ? '연결됨' : '연결 실패'}
                    </AlertTitle>
                    <AlertDescription>
                      {connectionStatus.message}
                    </AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="apiKey">API 키 (선택사항)</Label>
                  <Input
                    id="apiKey"
                    type="password"
                    value={formData.apiKey}
                    onChange={(e) =>
                      setFormData({ ...formData, apiKey: e.target.value })
                    }
                    placeholder="API 키를 입력하세요"
                  />
                  <p className="text-xs text-muted-foreground">
                    API 키가 없으면 모의 API가 사용됩니다. 실제 Carelink API 사용 시 API 키가 필요합니다.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="epochs">Epochs</Label>
                    <Input
                      id="epochs"
                      type="number"
                      min="1"
                      max="1000"
                      value={formData.epochs}
                      onChange={(e) =>
                        setFormData({ ...formData, epochs: parseInt(e.target.value) || 100 })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="batchSize">Batch Size</Label>
                    <Input
                      id="batchSize"
                      type="number"
                      min="1"
                      max="512"
                      value={formData.batchSize}
                      onChange={(e) =>
                        setFormData({ ...formData, batchSize: parseInt(e.target.value) || 32 })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="learningRate">Learning Rate</Label>
                  <Input
                    id="learningRate"
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    max="1"
                    value={formData.learningRate}
                    onChange={(e) =>
                      setFormData({ ...formData, learningRate: parseFloat(e.target.value) || 0.001 })
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="hiddenDim">Hidden Dim</Label>
                    <Input
                      id="hiddenDim"
                      type="number"
                      min="32"
                      max="512"
                      value={formData.hiddenDim}
                      onChange={(e) =>
                        setFormData({ ...formData, hiddenDim: parseInt(e.target.value) || 128 })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="numLayers">Num Layers</Label>
                    <Input
                      id="numLayers"
                      type="number"
                      min="1"
                      max="5"
                      value={formData.numLayers}
                      onChange={(e) =>
                        setFormData({ ...formData, numLayers: parseInt(e.target.value) || 2 })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dropout">Dropout</Label>
                  <Input
                    id="dropout"
                    type="number"
                    step="0.1"
                    min="0"
                    max="0.5"
                    value={formData.dropout}
                    onChange={(e) =>
                      setFormData({ ...formData, dropout: parseFloat(e.target.value) || 0.2 })
                    }
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="trainRatio">Train Ratio</Label>
                    <Input
                      id="trainRatio"
                      type="number"
                      step="0.05"
                      min="0.5"
                      max="0.9"
                      value={formData.trainRatio}
                      onChange={(e) =>
                        setFormData({ ...formData, trainRatio: parseFloat(e.target.value) || 0.7 })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="valRatio">Val Ratio</Label>
                    <Input
                      id="valRatio"
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="0.3"
                      value={formData.valRatio}
                      onChange={(e) =>
                        setFormData({ ...formData, valRatio: parseFloat(e.target.value) || 0.15 })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="testRatio">Test Ratio</Label>
                    <Input
                      id="testRatio"
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="0.3"
                      value={formData.testRatio}
                      onChange={(e) =>
                        setFormData({ ...formData, testRatio: parseFloat(e.target.value) || 0.15 })
                      }
                    />
                  </div>
                </div>

                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading ? '학습 중...' : '학습 시작'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* 학습 진행 상황 */}
          <Card>
            <CardHeader>
              <CardTitle>학습 진행 상황</CardTitle>
              <CardDescription>
                학습 작업의 진행 상황을 확인할 수 있습니다.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {progress ? (
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-sm font-medium">진행률</span>
                      <span className="text-sm text-muted-foreground">
                        {progress.progress.toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${progress.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">상태</p>
                      <p className="text-lg font-semibold">{progress.status}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">에폭</p>
                      <p className="text-lg font-semibold">
                        {progress.currentEpoch} / {progress.totalEpochs}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  학습을 시작하면 진행 상황이 여기에 표시됩니다.
                </p>
              )}
            </CardContent>
          </Card>

          {/* 학습된 모델 목록 */}
          <div className="lg:col-span-1">
            <TrainedModelList />
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

