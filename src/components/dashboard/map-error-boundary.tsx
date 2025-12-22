'use client';

import { Component, ReactNode } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, RefreshCw, WifiOff } from 'lucide-react';
import { ErrorDisplay } from '@/components/common/error-display';
import { toUserFriendlyError } from '@/lib/utils/error-handler';

interface Props {
  children: ReactNode;
  onRetry?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  isOffline: boolean;
}

export class MapErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      isOffline: !navigator.onLine,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      isOffline: !navigator.onLine,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('[MapErrorBoundary] 지도 로딩 오류:', error, errorInfo);
  }

  componentDidMount() {
    window.addEventListener('online', this.handleOnline);
    window.addEventListener('offline', this.handleOffline);
  }

  componentWillUnmount() {
    window.removeEventListener('online', this.handleOnline);
    window.removeEventListener('offline', this.handleOffline);
  }

  handleOnline = () => {
    this.setState({ isOffline: false });
    // 온라인 상태가 되면 자동으로 재시도
    if (this.state.hasError && this.props.onRetry) {
      this.setState({ hasError: false, error: null });
      this.props.onRetry();
    }
  };

  handleOffline = () => {
    this.setState({ isOffline: true });
  };

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onRetry) {
      this.props.onRetry();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.state.isOffline) {
        return (
          <div className="flex h-full items-center justify-center p-8">
            <Alert variant="destructive" className="max-w-md">
              <WifiOff className="h-4 w-4" />
              <AlertTitle>오프라인 모드</AlertTitle>
              <AlertDescription className="mt-2">
                인터넷 연결을 확인해주세요. 연결이 복구되면 자동으로 다시 시도합니다.
              </AlertDescription>
              <Button
                variant="outline"
                size="sm"
                onClick={this.handleRetry}
                className="mt-4"
                disabled={this.state.isOffline}
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                다시 시도
              </Button>
            </Alert>
          </div>
        );
      }

      const userFriendlyError = toUserFriendlyError(this.state.error || new Error('지도를 불러올 수 없습니다'));
      
      return (
        <div className="flex h-full items-center justify-center p-8">
          <div className="w-full max-w-md">
            <ErrorDisplay
              error={userFriendlyError}
              onRetry={this.handleRetry}
              showSolution={true}
            />
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

