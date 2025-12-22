'use client';

import { useState } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Play, CheckCircle2, XCircle, Copy, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  generatePredictRequest,
  generateBatchPredictRequest,
  generateTrainRequest,
  generateDatasetRequest,
  generateEvaluateRequest,
  generateEvaluateAnalyzeRequest,
  generateTrainSuggestConfigRequest,
  generateTrainAnalyzeRequest,
} from '@/lib/ai/mock-data';
import {
  predictRiskScore,
  batchPredict,
  getModels,
  getModel,
  deleteModel,
  startTraining,
  getTrainingJobs,
  getTrainingJobStatus,
  getTrainingMetrics,
  analyzeTraining,
  suggestTrainingConfig,
  getDatasets,
  getDataset,
  createDataset,
  deleteDataset,
  getDatasetSamples,
  evaluateModel,
  analyzeEvaluation,
  suggestEvaluateConfig,
  getRoot,
  getHealth,
  type AIPredictionRequest,
  type BatchPredictRequest,
  type TrainRequest,
  type CreateDatasetRequest,
  type EvaluateRequest,
} from '@/lib/ai/api';

interface ApiTestResult {
  success: boolean;
  data?: unknown;
  error?: string;
  statusCode?: number;
}

export default function AIServiceTestPage() {
  const { toast } = useToast();

  // 예측 API
  const [predictRequest, setPredictRequest] = useState<string>('');
  const [predictResult, setPredictResult] = useState<ApiTestResult | null>(null);
  const [isPredictLoading, setIsPredictLoading] = useState(false);

  // 배치 예측 API
  const [batchPredictRequest, setBatchPredictRequest] = useState<string>('');
  const [batchPredictResult, setBatchPredictResult] = useState<ApiTestResult | null>(null);
  const [isBatchPredictLoading, setIsBatchPredictLoading] = useState(false);

  // 모델 관리 API
  const [modelId, setModelId] = useState<string>('');
  const [modelsResult, setModelsResult] = useState<ApiTestResult | null>(null);
  const [modelResult, setModelResult] = useState<ApiTestResult | null>(null);
  const [isModelsLoading, setIsModelsLoading] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);

  // 학습 API
  const [trainRequest, setTrainRequest] = useState<string>('');
  const [trainJobId, setTrainJobId] = useState<string>('');
  const [trainResult, setTrainResult] = useState<ApiTestResult | null>(null);
  const [trainJobsResult, setTrainJobsResult] = useState<ApiTestResult | null>(null);
  const [trainJobStatusResult, setTrainJobStatusResult] = useState<ApiTestResult | null>(null);
  const [trainMetricsResult, setTrainMetricsResult] = useState<ApiTestResult | null>(null);
  const [isTrainLoading, setIsTrainLoading] = useState(false);
  const [isTrainJobsLoading, setIsTrainJobsLoading] = useState(false);
  const [isTrainJobStatusLoading, setIsTrainJobStatusLoading] = useState(false);
  const [isTrainMetricsLoading, setIsTrainMetricsLoading] = useState(false);

  // 데이터셋 API
  const [datasetRequest, setDatasetRequest] = useState<string>('');
  const [datasetId, setDatasetId] = useState<string>('');
  const [datasetsResult, setDatasetsResult] = useState<ApiTestResult | null>(null);
  const [datasetResult, setDatasetResult] = useState<ApiTestResult | null>(null);
  const [datasetSamplesResult, setDatasetSamplesResult] = useState<ApiTestResult | null>(null);
  const [isDatasetsLoading, setIsDatasetsLoading] = useState(false);
  const [isDatasetLoading, setIsDatasetLoading] = useState(false);
  const [isDatasetSamplesLoading, setIsDatasetSamplesLoading] = useState(false);

  // 평가 API
  const [evaluateRequest, setEvaluateRequest] = useState<string>('');
  const [evaluateResult, setEvaluateResult] = useState<ApiTestResult | null>(null);
  const [isEvaluateLoading, setIsEvaluateLoading] = useState(false);

  // 헬스 체크
  const [healthResult, setHealthResult] = useState<ApiTestResult | null>(null);
  const [isHealthLoading, setIsHealthLoading] = useState(false);

  // 루트
  const [rootResult, setRootResult] = useState<ApiTestResult | null>(null);
  const [isRootLoading, setIsRootLoading] = useState(false);

  const handleGenerateMock = (type: string) => {
    try {
      let mockData: unknown;
      switch (type) {
        case 'predict':
          mockData = generatePredictRequest();
          setPredictRequest(JSON.stringify(mockData, null, 2));
          break;
        case 'batchPredict':
          mockData = generateBatchPredictRequest();
          setBatchPredictRequest(JSON.stringify(mockData, null, 2));
          break;
        case 'train':
          mockData = generateTrainRequest();
          setTrainRequest(JSON.stringify(mockData, null, 2));
          break;
        case 'dataset':
          mockData = generateDatasetRequest();
          setDatasetRequest(JSON.stringify(mockData, null, 2));
          break;
        case 'evaluate':
          mockData = generateEvaluateRequest();
          setEvaluateRequest(JSON.stringify(mockData, null, 2));
          break;
        default:
          toast({
            title: '오류',
            description: '알 수 없는 타입입니다.',
            variant: 'destructive',
          });
          return;
      }
      toast({
        title: '목업 데이터 생성 완료',
        description: '목업 데이터가 생성되었습니다.',
      });
    } catch (error) {
      toast({
        title: '오류',
        description: error instanceof Error ? error.message : '목업 데이터 생성 실패',
        variant: 'destructive',
      });
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: '복사 완료',
      description: '클립보드에 복사되었습니다.',
    });
  };

  const handleApiCall = async (
    apiCall: () => Promise<unknown>,
    setResult: (result: ApiTestResult) => void,
    setIsLoading: (loading: boolean) => void
  ) => {
    setIsLoading(true);
    setResult(null);
    try {
      const data = await apiCall();
      setResult({
        success: true,
        data,
      });
      toast({
        title: '성공',
        description: 'API 호출이 성공했습니다.',
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : '알 수 없는 오류';
      setResult({
        success: false,
        error: errorMessage,
      });
      toast({
        title: '실패',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const renderApiSection = (
    title: string,
    description: string,
    requestValue: string,
    onRequestChange: (value: string) => void,
    result: ApiTestResult | null,
    isLoading: boolean,
    onGenerateMock: () => void,
    onApiCall: () => void,
    method: string = 'POST',
    pathParams?: { label: string; value: string; onChange: (value: string) => void }[]
  ) => {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {pathParams && pathParams.length > 0 && (
            <div className="space-y-2">
              {pathParams.map((param, index) => (
                <div key={index} className="space-y-2">
                  <Label htmlFor={`param-${index}`}>{param.label}</Label>
                  <Input
                    id={`param-${index}`}
                    value={param.value}
                    onChange={(e) => param.onChange(e.target.value)}
                    placeholder={`${param.label} 입력`}
                  />
                </div>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="request">요청 데이터 ({method})</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={onGenerateMock}
                className="gap-2"
              >
                <Sparkles className="h-4 w-4" />
                목업 데이터 생성
              </Button>
            </div>
            <Textarea
              id="request"
              value={requestValue}
              onChange={(e) => onRequestChange(e.target.value)}
              placeholder="JSON 형식으로 입력하세요..."
              className="font-mono text-sm min-h-[200px]"
            />
          </div>
          <Button
            onClick={onApiCall}
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                호출 중...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                API 호출
              </>
            )}
          </Button>
          {result && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>응답 결과</Label>
                {result.data && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopy(JSON.stringify(result.data, null, 2))}
                    className="gap-2"
                  >
                    <Copy className="h-4 w-4" />
                    복사
                  </Button>
                )}
              </div>
              <Alert variant={result.success ? 'default' : 'destructive'}>
                <div className="flex items-center gap-2 mb-2">
                  {result.success ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-600" />
                  )}
                  <span className="font-semibold">
                    {result.success ? '성공' : '실패'}
                  </span>
                  {result.statusCode && (
                    <span className="text-sm text-muted-foreground">
                      (HTTP {result.statusCode})
                    </span>
                  )}
                </div>
                {result.error && (
                  <AlertDescription className="font-mono text-sm">
                    {result.error}
                  </AlertDescription>
                )}
                {result.data && (
                  <AlertDescription>
                    <pre className="font-mono text-xs overflow-auto max-h-[400px] bg-muted p-2 rounded">
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </AlertDescription>
                )}
              </Alert>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <MainLayout>
      <div className="container mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">AI 서비스 API 테스트</h1>
          <p className="text-muted-foreground mt-1">
            CareLink AI Service의 모든 API를 테스트할 수 있습니다.
          </p>
        </div>

        <Tabs defaultValue="predict" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="predict">예측</TabsTrigger>
            <TabsTrigger value="models">모델</TabsTrigger>
            <TabsTrigger value="training">학습</TabsTrigger>
            <TabsTrigger value="datasets">데이터셋</TabsTrigger>
            <TabsTrigger value="evaluate">평가</TabsTrigger>
            <TabsTrigger value="health">헬스</TabsTrigger>
          </TabsList>

          {/* 예측 API */}
          <TabsContent value="predict" className="space-y-4">
            {renderApiSection(
              'POST /api/v1/predict',
              '위치 데이터를 기반으로 위험 점수를 계산합니다.',
              predictRequest,
              setPredictRequest,
              predictResult,
              isPredictLoading,
              () => handleGenerateMock('predict'),
              () =>
                handleApiCall(
                  async () => {
                    const request = JSON.parse(predictRequest) as AIPredictionRequest;
                    return await predictRiskScore(request);
                  },
                  setPredictResult,
                  setIsPredictLoading
                )
            )}

            {renderApiSection(
              'POST /api/v1/predict/batch',
              '여러 환자에 대한 위험 점수를 일괄 계산합니다.',
              batchPredictRequest,
              setBatchPredictRequest,
              batchPredictResult,
              isBatchPredictLoading,
              () => handleGenerateMock('batchPredict'),
              () =>
                handleApiCall(
                  async () => {
                    const request = JSON.parse(batchPredictRequest) as BatchPredictRequest;
                    return await batchPredict(request);
                  },
                  setBatchPredictResult,
                  setIsBatchPredictLoading
                )
            )}
          </TabsContent>

          {/* 모델 관리 API */}
          <TabsContent value="models" className="space-y-4">
            {renderApiSection(
              'GET /api/v1/models',
              '현재 사용 중인 AI 모델들의 정보를 조회합니다.',
              '',
              () => {},
              modelsResult,
              isModelsLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => await getModels(),
                  setModelsResult,
                  setIsModelsLoading
                ),
              'GET'
            )}

            {renderApiSection(
              'GET /api/v1/models/{model_id}',
              '특정 모델의 상세 정보를 조회합니다.',
              '',
              () => {},
              modelResult,
              isModelLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => {
                    if (!modelId.trim()) {
                      throw new Error('모델 ID를 입력해주세요.');
                    }
                    return await getModel(modelId);
                  },
                  setModelResult,
                  setIsModelLoading
                ),
              'GET',
              [
                {
                  label: '모델 ID',
                  value: modelId,
                  onChange: setModelId,
                },
              ]
            )}

            <Card>
              <CardHeader>
                <CardTitle>DELETE /api/v1/models/{'{model_id}'}</CardTitle>
                <CardDescription>특정 모델을 삭제합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="delete-model-id">모델 ID</Label>
                  <Input
                    id="delete-model-id"
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    placeholder="모델 ID 입력"
                  />
                </div>
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        if (!modelId.trim()) {
                          throw new Error('모델 ID를 입력해주세요.');
                        }
                        await deleteModel(modelId);
                        return { message: '모델이 삭제되었습니다.' };
                      },
                      setModelResult,
                      setIsModelLoading
                    )
                  }
                  disabled={isModelLoading}
                  variant="destructive"
                  className="w-full"
                >
                  {isModelLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      삭제 중...
                    </>
                  ) : (
                    '모델 삭제'
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 학습 API */}
          <TabsContent value="training" className="space-y-4">
            {renderApiSection(
              'POST /api/v1/train',
              '모델 학습을 시작합니다.',
              trainRequest,
              setTrainRequest,
              trainResult,
              isTrainLoading,
              () => handleGenerateMock('train'),
              () =>
                handleApiCall(
                  async () => {
                    const request = JSON.parse(trainRequest) as TrainRequest;
                    const result = await startTraining(request);
                    setTrainJobId(result.jobId);
                    return result;
                  },
                  setTrainResult,
                  setIsTrainLoading
                )
            )}

            {renderApiSection(
              'GET /api/v1/train',
              '모든 학습 작업 목록을 조회합니다.',
              '',
              () => {},
              trainJobsResult,
              isTrainJobsLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => await getTrainingJobs(),
                  setTrainJobsResult,
                  setIsTrainJobsLoading
                ),
              'GET'
            )}

            {renderApiSection(
              'GET /api/v1/train/{job_id}',
              '학습 작업의 현재 상태를 조회합니다.',
              '',
              () => {},
              trainJobStatusResult,
              isTrainJobStatusLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => {
                    if (!trainJobId.trim()) {
                      throw new Error('학습 작업 ID를 입력해주세요.');
                    }
                    return await getTrainingJobStatus(trainJobId);
                  },
                  setTrainJobStatusResult,
                  setIsTrainJobStatusLoading
                ),
              'GET',
              [
                {
                  label: '학습 작업 ID',
                  value: trainJobId,
                  onChange: setTrainJobId,
                },
              ]
            )}

            {renderApiSection(
              'GET /api/v1/train/{job_id}/metrics',
              '학습 작업의 상세 메트릭을 조회합니다.',
              '',
              () => {},
              trainMetricsResult,
              isTrainMetricsLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => {
                    if (!trainJobId.trim()) {
                      throw new Error('학습 작업 ID를 입력해주세요.');
                    }
                    return await getTrainingMetrics(trainJobId);
                  },
                  setTrainMetricsResult,
                  setIsTrainMetricsLoading
                ),
              'GET',
              [
                {
                  label: '학습 작업 ID',
                  value: trainJobId,
                  onChange: setTrainJobId,
                },
              ]
            )}

            <Card>
              <CardHeader>
                <CardTitle>POST /api/v1/train/{'{job_id}'}/analyze</CardTitle>
                <CardDescription>학습 결과를 분석하여 개선 방안을 제안합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="analyze-job-id">학습 작업 ID</Label>
                  <Input
                    id="analyze-job-id"
                    value={trainJobId}
                    onChange={(e) => setTrainJobId(e.target.value)}
                    placeholder="학습 작업 ID 입력"
                  />
                </div>
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        if (!trainJobId.trim()) {
                          throw new Error('학습 작업 ID를 입력해주세요.');
                        }
                        return await analyzeTraining(trainJobId);
                      },
                      setTrainResult,
                      setIsTrainLoading
                    )
                  }
                  disabled={isTrainLoading}
                  className="w-full"
                >
                  {isTrainLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      분석 중...
                    </>
                  ) : (
                    '학습 결과 분석'
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>POST /api/v1/train/suggest-config</CardTitle>
                <CardDescription>재학습 설정을 제안합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="suggest-job-id">학습 작업 ID</Label>
                  <Input
                    id="suggest-job-id"
                    value={trainJobId}
                    onChange={(e) => setTrainJobId(e.target.value)}
                    placeholder="학습 작업 ID 입력"
                  />
                </div>
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        if (!trainJobId.trim()) {
                          throw new Error('학습 작업 ID를 입력해주세요.');
                        }
                        return await suggestTrainingConfig(trainJobId);
                      },
                      setTrainResult,
                      setIsTrainLoading
                    )
                  }
                  disabled={isTrainLoading}
                  className="w-full"
                >
                  {isTrainLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      제안 생성 중...
                    </>
                  ) : (
                    '설정 제안 조회'
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 데이터셋 관리 API */}
          <TabsContent value="datasets" className="space-y-4">
            {renderApiSection(
              'GET /api/v1/datasets',
              '모든 데이터셋의 목록을 조회합니다.',
              '',
              () => {},
              datasetsResult,
              isDatasetsLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => await getDatasets(),
                  setDatasetsResult,
                  setIsDatasetsLoading
                ),
              'GET'
            )}

            {renderApiSection(
              'GET /api/v1/datasets/{dataset_id}',
              '특정 데이터셋의 상세 정보를 조회합니다.',
              '',
              () => {},
              datasetResult,
              isDatasetLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => {
                    if (!datasetId.trim()) {
                      throw new Error('데이터셋 ID를 입력해주세요.');
                    }
                    return await getDataset(datasetId);
                  },
                  setDatasetResult,
                  setIsDatasetLoading
                ),
              'GET',
              [
                {
                  label: '데이터셋 ID',
                  value: datasetId,
                  onChange: setDatasetId,
                },
              ]
            )}

            {renderApiSection(
              'POST /api/v1/datasets',
              '새로운 데이터셋을 생성합니다.',
              datasetRequest,
              setDatasetRequest,
              datasetResult,
              isDatasetLoading,
              () => handleGenerateMock('dataset'),
              () =>
                handleApiCall(
                  async () => {
                    const request = JSON.parse(datasetRequest) as CreateDatasetRequest;
                    return await createDataset(request);
                  },
                  setDatasetResult,
                  setIsDatasetLoading
                )
            )}

            {renderApiSection(
              'GET /api/v1/datasets/{dataset_id}/samples',
              '데이터셋의 샘플 데이터를 조회합니다.',
              '',
              () => {},
              datasetSamplesResult,
              isDatasetSamplesLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => {
                    if (!datasetId.trim()) {
                      throw new Error('데이터셋 ID를 입력해주세요.');
                    }
                    return await getDatasetSamples(datasetId, { limit: 10, offset: 0 });
                  },
                  setDatasetSamplesResult,
                  setIsDatasetSamplesLoading
                ),
              'GET',
              [
                {
                  label: '데이터셋 ID',
                  value: datasetId,
                  onChange: setDatasetId,
                },
              ]
            )}

            <Card>
              <CardHeader>
                <CardTitle>DELETE /api/v1/datasets/{'{dataset_id}'}</CardTitle>
                <CardDescription>특정 데이터셋을 삭제합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="delete-dataset-id">데이터셋 ID</Label>
                  <Input
                    id="delete-dataset-id"
                    value={datasetId}
                    onChange={(e) => setDatasetId(e.target.value)}
                    placeholder="데이터셋 ID 입력"
                  />
                </div>
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        if (!datasetId.trim()) {
                          throw new Error('데이터셋 ID를 입력해주세요.');
                        }
                        await deleteDataset(datasetId);
                        return { message: '데이터셋이 삭제되었습니다.' };
                      },
                      setDatasetResult,
                      setIsDatasetLoading
                    )
                  }
                  disabled={isDatasetLoading}
                  variant="destructive"
                  className="w-full"
                >
                  {isDatasetLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      삭제 중...
                    </>
                  ) : (
                    '데이터셋 삭제'
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 평가 API */}
          <TabsContent value="evaluate" className="space-y-4">
            {renderApiSection(
              'POST /api/v1/evaluate',
              '모델 평가를 실행합니다.',
              evaluateRequest,
              setEvaluateRequest,
              evaluateResult,
              isEvaluateLoading,
              () => handleGenerateMock('evaluate'),
              () =>
                handleApiCall(
                  async () => {
                    const request = JSON.parse(evaluateRequest) as EvaluateRequest;
                    return await evaluateModel(request);
                  },
                  setEvaluateResult,
                  setIsEvaluateLoading
                )
            )}

            <Card>
              <CardHeader>
                <CardTitle>POST /api/v1/evaluate/analyze</CardTitle>
                <CardDescription>평가 결과를 분석합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="evaluate-analyze">요청 데이터 (POST)</Label>
                  <Textarea
                    id="evaluate-analyze"
                    value={JSON.stringify(generateEvaluateAnalyzeRequest(), null, 2)}
                    readOnly
                    className="font-mono text-sm min-h-[150px]"
                  />
                </div>
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        return await analyzeEvaluation(generateEvaluateAnalyzeRequest());
                      },
                      setEvaluateResult,
                      setIsEvaluateLoading
                    )
                  }
                  disabled={isEvaluateLoading}
                  className="w-full"
                >
                  {isEvaluateLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      분석 중...
                    </>
                  ) : (
                    '평가 결과 분석'
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>POST /api/v1/evaluate/suggest-config</CardTitle>
                <CardDescription>재학습 설정을 제안합니다.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={() =>
                    handleApiCall(
                      async () => {
                        return await suggestEvaluateConfig();
                      },
                      setEvaluateResult,
                      setIsEvaluateLoading
                    )
                  }
                  disabled={isEvaluateLoading}
                  className="w-full"
                >
                  {isEvaluateLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      제안 생성 중...
                    </>
                  ) : (
                    '설정 제안 조회'
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* 헬스 체크 */}
          <TabsContent value="health" className="space-y-4">
            {renderApiSection(
              'GET /',
              '서비스 기본 정보를 조회합니다.',
              '',
              () => {},
              rootResult,
              isRootLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => await getRoot(),
                  setRootResult,
                  setIsRootLoading
                ),
              'GET'
            )}

            {renderApiSection(
              'GET /health',
              '서비스 상태를 확인합니다.',
              '',
              () => {},
              healthResult,
              isHealthLoading,
              () => {},
              () =>
                handleApiCall(
                  async () => await getHealth(),
                  setHealthResult,
                  setIsHealthLoading
                ),
              'GET'
            )}
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}

