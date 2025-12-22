'use client';

import { HelpCircle } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';
import { cn } from '@/lib/utils';

interface HelpTooltipProps {
  /**
   * 도움말 내용
   */
  content: string;
  /**
   * 아이콘 크기
   */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /**
   * 추가 클래스명
   */
  className?: string;
  /**
   * 툴팁 위치
   */
  side?: 'top' | 'right' | 'bottom' | 'left';
}

/**
 * 도움말 툴팁 컴포넌트
 * "?" 아이콘을 클릭하면 도움말이 표시됩니다.
 */
export function HelpTooltip({ 
  content, 
  size = 'sm', 
  className,
  side = 'top'
}: HelpTooltipProps) {
  const iconSize = getIconSize(size);

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className={cn(
              'inline-flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded',
              className
            )}
            aria-label="도움말 보기"
          >
            <STANDARD_ICONS.navigation.support className={iconSize} aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs">
          <p>{content}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

