'use client';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, X } from 'lucide-react';
import type { UserFriendlyError } from '@/lib/utils/error-handler';
import { cn } from '@/lib/utils';

interface ErrorDisplayProps {
  error: UserFriendlyError;
  onRetry?: () => void;
  onDismiss?: () => void;
  className?: string;
  showSolution?: boolean;
}

export function ErrorDisplay({
  error,
  onRetry,
  onDismiss,
  className,
  showSolution = true,
}: ErrorDisplayProps) {
  return (
    <Alert variant="destructive" className={cn('relative', className)}>
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>{error.message}</AlertTitle>
      {showSolution && error.solution && (
        <AlertDescription className="mt-2">
          {error.solution}
        </AlertDescription>
      )}
      <div className="flex items-center gap-2 mt-4">
        {error.canRetry && onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            다시 시도
          </Button>
        )}
        {onDismiss && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onDismiss}
            className="text-destructive-foreground/70 hover:text-destructive-foreground"
          >
            <X className="h-3 w-3 mr-1" />
            닫기
          </Button>
        )}
      </div>
    </Alert>
  );
}

