'use client';

import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PrimaryActionButtonProps extends ButtonProps {
  /**
   * 버튼 배치 위치
   */
  placement?: 'topRight' | 'formBottomRight' | 'fixedBottom' | 'modalBottomRight';
  /**
   * 전체 너비 사용 여부 (모바일)
   */
  fullWidthOnMobile?: boolean;
}

/**
 * 주요 액션 버튼 컴포넌트
 * 일관된 스타일과 배치를 위한 래퍼 컴포넌트
 */
export function PrimaryActionButton({
  placement = 'formBottomRight',
  fullWidthOnMobile = false,
  className,
  size = 'lg',
  variant = 'default',
  ...props
}: PrimaryActionButtonProps) {
  const placementClasses = {
    topRight: 'ml-auto',
    formBottomRight: 'ml-auto',
    fixedBottom: 'fixed bottom-20 right-6 z-50 shadow-lg',
    modalBottomRight: 'ml-auto',
  };

  return (
    <Button
      size={size}
      variant={variant}
      className={cn(
        placementClasses[placement],
        fullWidthOnMobile && 'w-full md:w-auto',
        className
      )}
      {...props}
    />
  );
}

