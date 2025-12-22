'use client';

import { useModelStore } from '../store/modelStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, Clock, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { useToast } from '@/hooks/use-toast';
import type { ModelStatus } from '../types';

function getStatusBadge(status: ModelStatus) {
  switch (status) {
    case 'completed':
      return (
        <Badge variant="default" className="bg-green-500">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          완료
        </Badge>
      );
    case 'running':
      return (
        <Badge variant="default" className="bg-blue-500">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          학습 중
        </Badge>
      );
    case 'failed':
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3 mr-1" />
          실패
        </Badge>
      );
    case 'idle':
    default:
      return (
        <Badge variant="secondary">
          <Clock className="h-3 w-3 mr-1" />
          대기
        </Badge>
      );
  }
}

export function TrainedModelList() {
  const { models, deleteModel } = useModelStore();
  const { toast } = useToast();

  const handleDelete = (id: string, name: string) => {
    if (confirm(`모델 "${name}"을 삭제하시겠습니까?`)) {
      deleteModel(id);
      toast({
        title: '모델 삭제',
        description: `모델 "${name}"이 삭제되었습니다.`,
      });
    }
  };

  // 최신순으로 정렬
  const sortedModels = [...models].sort((a, b) => {
    const dateA = new Date(a.completedAt || a.createdAt).getTime();
    const dateB = new Date(b.completedAt || b.createdAt).getTime();
    return dateB - dateA;
  });

  if (sortedModels.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>학습된 모델</CardTitle>
          <CardDescription>
            학습이 완료된 모델 목록이 여기에 표시됩니다.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8">
            아직 학습된 모델이 없습니다.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>학습된 모델</CardTitle>
        <CardDescription>
          총 {sortedModels.length}개의 모델
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {sortedModels.map((model) => (
          <Card key={model.id} className="border">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-base">{model.name}</CardTitle>
                  <CardDescription className="text-xs mt-1">
                    버전: {model.version}
                  </CardDescription>
                </div>
                {getStatusBadge(model.status)}
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              <div className="text-xs text-muted-foreground space-y-1">
                <div>
                  Epochs: {model.hyperparameters.epochs} | Batch Size:{' '}
                  {model.hyperparameters.batchSize} | LR:{' '}
                  {model.hyperparameters.learningRate}
                </div>
                {model.completedAt && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-3 w-3" />
                    <span>
                      완료일:{' '}
                      {new Date(model.completedAt).toLocaleString('ko-KR', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {model.duration && ` (소요 시간: ${model.duration.toFixed(1)}분)`}
                    </span>
                  </div>
                )}
                {model.finalMetrics && (
                  <div className="pt-1 border-t">
                    <div className="font-medium text-foreground mb-1">성능 지표:</div>
                    <div className="grid grid-cols-2 gap-1 text-xs">
                      <div>Test Accuracy: {(model.finalMetrics.test_accuracy * 100).toFixed(1)}%</div>
                      <div>Val Loss: {model.finalMetrics.val_loss.toFixed(4)}</div>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex justify-end pt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(model.id, model.name)}
                  className="h-8 w-8 p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </CardContent>
    </Card>
  );
}

