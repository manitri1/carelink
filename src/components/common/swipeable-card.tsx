'use client';

import { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Trash2, Edit, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SwipeableCardProps {
  children: React.ReactNode;
  onDelete?: () => void;
  onEdit?: () => void;
  className?: string;
  disabled?: boolean;
}

/**
 * 스와이프 가능한 카드 컴포넌트
 * 좌우 스와이프로 삭제/수정 액션 표시
 */
export function SwipeableCard({
  children,
  onDelete,
  onEdit,
  className,
  disabled = false,
}: SwipeableCardProps) {
  const [translateX, setTranslateX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef<number>(0);
  const currentX = useRef<number>(0);
  const cardRef = useRef<HTMLDivElement>(null);

  const SWIPE_THRESHOLD = 80; // 스와이프 임계값 (px)
  const ACTION_WIDTH = 120; // 액션 버튼 영역 너비

  useEffect(() => {
    if (disabled) return;

    const card = cardRef.current;
    if (!card) return;

    const handleTouchStart = (e: TouchEvent) => {
      startX.current = e.touches[0].clientX;
      currentX.current = startX.current;
      setIsDragging(true);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isDragging) return;

      currentX.current = e.touches[0].clientX;
      const deltaX = currentX.current - startX.current;

      // 오른쪽으로 스와이프 (삭제/수정 버튼 표시)
      if (deltaX < 0) {
        setTranslateX(Math.max(deltaX, -ACTION_WIDTH));
      } else {
        // 왼쪽으로 스와이프 (원래 위치로)
        setTranslateX(Math.min(deltaX, 0));
      }
    };

    const handleTouchEnd = () => {
      if (!isDragging) return;

      const deltaX = currentX.current - startX.current;

      if (Math.abs(deltaX) > SWIPE_THRESHOLD) {
        // 임계값을 넘으면 액션 버튼 표시 또는 원래 위치로
        if (deltaX < 0) {
          setTranslateX(-ACTION_WIDTH);
        } else {
          setTranslateX(0);
        }
      } else {
        // 임계값 미만이면 원래 위치로
        setTranslateX(0);
      }

      setIsDragging(false);
    };

    card.addEventListener('touchstart', handleTouchStart, { passive: true });
    card.addEventListener('touchmove', handleTouchMove, { passive: true });
    card.addEventListener('touchend', handleTouchEnd);

    return () => {
      card.removeEventListener('touchstart', handleTouchStart);
      card.removeEventListener('touchmove', handleTouchMove);
      card.removeEventListener('touchend', handleTouchEnd);
    };
  }, [isDragging, disabled]);

  const handleReset = () => {
    setTranslateX(0);
  };

  const hasActions = onDelete || onEdit;

  return (
    <div className="relative overflow-hidden" ref={cardRef}>
      {/* 액션 버튼 영역 */}
      {hasActions && (
        <div className="absolute right-0 top-0 bottom-0 flex items-center gap-1 pr-2">
          {onEdit && (
            <Button
              variant="secondary"
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
                handleReset();
              }}
            >
              <Edit className="h-5 w-5" />
            </Button>
          )}
          {onDelete && (
            <Button
              variant="destructive"
              size="icon"
              className="h-12 w-12 rounded-full"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
                handleReset();
              }}
            >
              <Trash2 className="h-5 w-5" />
            </Button>
          )}
        </div>
      )}

      {/* 카드 컨텐츠 */}
      <Card
        className={cn(
          'relative transition-transform duration-200 ease-out',
          className
        )}
        style={{
          transform: `translateX(${translateX}px)`,
        }}
      >
        {children}
      </Card>
    </div>
  );
}

