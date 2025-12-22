'use client';

import * as React from 'react';
import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AccessibleIconButtonProps extends Omit<ButtonProps, 'aria-label'> {
  /**
   * 스크린 리더를 위한 라벨 (필수)
   */
  'aria-label': string;
  /**
   * 아이콘 컴포넌트
   */
  icon: React.ReactNode;
  /**
   * 추가 설명 (선택사항)
   */
  'aria-describedby'?: string;
}

/**
 * 접근성을 고려한 아이콘 버튼 컴포넌트
 * - 필수 aria-label 제공
 * - 키보드 접근 가능
 * - 포커스 표시 개선
 */
export const AccessibleIconButton = React.forwardRef<
  HTMLButtonElement,
  AccessibleIconButtonProps
>(({ icon, className, 'aria-label': ariaLabel, 'aria-describedby': ariaDescribedBy, ...props }, ref) => {
  return (
    <Button
      ref={ref}
      variant={props.variant || 'ghost'}
      size={props.size || 'icon'}
      className={cn('focus-visible:ring-2 focus-visible:ring-offset-2', className)}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      {...props}
    >
      {icon}
      <span className="sr-only">{ariaLabel}</span>
    </Button>
  );
});

AccessibleIconButton.displayName = 'AccessibleIconButton';

