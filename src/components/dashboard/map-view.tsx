'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { LocationLog } from '@/lib/location/types';
import { LoadingState } from '@/components/common/loading-state';
import { MapErrorBoundary } from './map-error-boundary';
import { Skeleton } from '@/components/ui/skeleton';

// MapView를 동적 임포트로 변경하여 SSR 방지
const MapViewClient = dynamic(
  () => import('./map-view-client').then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full relative">
        <Skeleton className="h-full w-full absolute inset-0" />
        <div className="absolute inset-0 flex items-center justify-center">
          <LoadingState
            message="지도를 불러오는 중..."
            showProgress={false}
          />
        </div>
      </div>
    ),
  }
);

interface MapViewProps {
  location?: LocationLog | null;
  locations?: LocationLog[];
  height?: string;
  maxPoints?: number;
  timeRange?: { start: Date; end: Date };
}

export function MapView(props: MapViewProps) {
  const [retryKey, setRetryKey] = useState(0);

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1);
  };

  return (
    <div className="relative" style={{ height: props.height || '500px' }}>
      <MapErrorBoundary key={retryKey} onRetry={handleRetry}>
        <MapViewClient {...props} />
      </MapErrorBoundary>
    </div>
  );
}

