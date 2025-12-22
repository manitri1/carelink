'use client';

import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
  disabled?: boolean;
  threshold?: number; // 픽셀 단위, 기본 80px
  className?: string;
}

export function PullToRefresh({
  onRefresh,
  children,
  disabled = false,
  threshold = 80,
  className,
}: PullToRefreshProps) {
  const [isPulling, setIsPulling] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const startY = useRef<number>(0);
  const currentY = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled) return;

    const container = containerRef.current;
    if (!container) return;

    const handleTouchStart = (e: TouchEvent) => {
      // 스크롤이 맨 위에 있을 때만 작동
      if (container.scrollTop > 0) return;

      startY.current = e.touches[0].clientY;
      currentY.current = startY.current;
      setIsPulling(true);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isPulling) return;

      currentY.current = e.touches[0].clientY;
      const distance = currentY.current - startY.current;

      // 아래로 당길 때만 작동
      if (distance > 0 && container.scrollTop === 0) {
        e.preventDefault();
        setPullDistance(Math.min(distance, threshold * 1.5));
      } else {
        setIsPulling(false);
        setPullDistance(0);
      }
    };

    const handleTouchEnd = async () => {
      if (!isPulling) return;

      if (pullDistance >= threshold) {
        setIsRefreshing(true);
        try {
          await onRefresh();
        } finally {
          setIsRefreshing(false);
        }
      }

      setIsPulling(false);
      setPullDistance(0);
    };

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd);

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isPulling, pullDistance, threshold, onRefresh, disabled]);

  const progress = Math.min((pullDistance / threshold) * 100, 100);
  const shouldShowIndicator = isPulling || isRefreshing;

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {/* Pull to refresh indicator */}
      {shouldShowIndicator && (
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-center z-50 transition-transform duration-200"
          style={{
            transform: `translateY(${Math.min(pullDistance, threshold) - 40}px)`,
            opacity: Math.min(progress / 100, 1),
          }}
        >
          <div className="flex flex-col items-center gap-2 bg-background/95 backdrop-blur-sm rounded-full px-4 py-2 shadow-lg border">
            <RefreshCw
              className={cn(
                'h-5 w-5 text-primary transition-transform',
                isRefreshing && 'animate-spin'
              )}
              style={{
                transform: isRefreshing ? 'rotate(0deg)' : `rotate(${progress * 3.6}deg)`,
              }}
            />
            <span className="text-xs text-muted-foreground">
              {isRefreshing ? '새로고침 중...' : pullDistance >= threshold ? '놓으면 새로고침' : '당겨서 새로고침'}
            </span>
          </div>
        </div>
      )}

      {/* Content */}
      <div
        style={{
          transform: shouldShowIndicator ? `translateY(${Math.min(pullDistance, threshold)}px)` : 'translateY(0)',
          transition: isRefreshing ? 'transform 0.2s ease-out' : 'none',
        }}
      >
        {children}
      </div>
    </div>
  );
}

