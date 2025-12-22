'use client';

import { CheckCircle2, Clock, AlertCircle, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export type ProcessingStepStatus = 'pending' | 'processing' | 'completed' | 'error';

export interface ProcessingStep {
  step: string;
  label: string;
  status: ProcessingStepStatus;
  duration?: number; // 처리 시간 (ms)
  error?: string;
}

interface ProcessingStatusStepsProps {
  steps: ProcessingStep[];
  className?: string;
}

export function ProcessingStatusSteps({ steps, className }: ProcessingStatusStepsProps) {
  const getStepIcon = (status: ProcessingStepStatus) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case 'processing':
        return <Loader2 className="h-4 w-4 text-blue-600 dark:text-blue-400 animate-spin" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />;
      case 'pending':
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStepBadgeVariant = (status: ProcessingStepStatus): 'default' | 'secondary' | 'destructive' => {
    switch (status) {
      case 'completed':
        return 'default';
      case 'error':
        return 'destructive';
      case 'processing':
        return 'secondary';
      case 'pending':
      default:
        return 'secondary';
    }
  };

  const getStepLabel = (status: ProcessingStepStatus): string => {
    switch (status) {
      case 'completed':
        return '완료';
      case 'processing':
        return '처리 중';
      case 'error':
        return '오류';
      case 'pending':
      default:
        return '대기 중';
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">위치 데이터 처리 상태</CardTitle>
        <CardDescription>각 단계별 처리 진행 상황</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {steps.map((step, index) => (
            <div key={step.step} className="flex items-center justify-between p-2 rounded-lg border">
              <div className="flex items-center gap-3 flex-1">
                <div className="flex-shrink-0">
                  {getStepIcon(step.status)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{step.label}</div>
                  {step.error && (
                    <div className="text-xs text-red-600 dark:text-red-400 mt-1">
                      {step.error}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {step.duration !== undefined && step.status === 'completed' && (
                  <span className="text-xs text-muted-foreground">
                    {step.duration}ms
                  </span>
                )}
                <Badge variant={getStepBadgeVariant(step.status)} className="text-xs">
                  {getStepLabel(step.status)}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

