'use client';

import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';
import { cn } from '@/lib/utils';

interface HelpDialogProps {
  /**
   * 도움말 제목
   */
  title: string;
  /**
   * 도움말 내용
   */
  content: React.ReactNode;
  /**
   * 아이콘 크기
   */
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /**
   * 추가 클래스명
   */
  className?: string;
  /**
   * 트리거 버튼 텍스트 (선택사항)
   */
  triggerText?: string;
}

/**
 * 상세 도움말 다이얼로그 컴포넌트
 * "?" 아이콘을 클릭하면 상세 도움말이 모달로 표시됩니다.
 */
export function HelpDialog({ 
  title, 
  content, 
  size = 'sm',
  className,
  triggerText
}: HelpDialogProps) {
  const [open, setOpen] = useState(false);
  const iconSize = getIconSize(size);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerText ? (
          <Button variant="ghost" size="sm" className={cn('gap-2', className)}>
            <STANDARD_ICONS.navigation.support className={iconSize} />
            {triggerText}
          </Button>
        ) : (
          <button
            type="button"
            className={cn(
              'inline-flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded',
              className
            )}
            aria-label="상세 도움말 보기"
          >
            <STANDARD_ICONS.navigation.support className={iconSize} aria-hidden="true" />
          </button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <STANDARD_ICONS.navigation.support className={getIconSize('md')} />
            {title}
          </DialogTitle>
          <DialogDescription>
            {typeof content === 'string' ? (
              <p className="mt-4 whitespace-pre-line">{content}</p>
            ) : (
              <div className="mt-4">{content}</div>
            )}
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

