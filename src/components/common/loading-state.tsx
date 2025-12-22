'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface LoadingStateProps {
  message?: string;
  progress?: number; // 0-100
  onCancel?: () => void;
  showProgress?: boolean;
  className?: string;
}

export function LoadingState({
  message = '로딩 중...',
  progress,
  onCancel,
  showProgress = false,
  className,
}: LoadingStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center p-8 space-y-4', className)}>
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
      <div className="text-center space-y-2">
        <p className="text-sm font-medium">{message}</p>
        {showProgress && progress !== undefined && (
          <div className="w-full max-w-xs space-y-2">
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{Math.round(progress)}%</p>
          </div>
        )}
      </div>
      {onCancel && (
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <X className="h-4 w-4 mr-1" />
          취소
        </Button>
      )}
    </div>
  );
}

interface LoadingOverlayProps extends LoadingStateProps {
  visible: boolean;
}

export function LoadingOverlay({ visible, ...props }: LoadingOverlayProps) {
  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
      <LoadingState {...props} />
    </div>
  );
}

