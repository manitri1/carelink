'use client';

import { useEffect, useRef } from 'react';

interface AriaLiveRegionProps {
  level?: 'polite' | 'assertive' | 'off';
  children?: React.ReactNode;
}

/**
 * ARIA 라이브 영역 컴포넌트
 * 동적 콘텐츠 업데이트를 스크린 리더에 알림
 */
export function AriaLiveRegion({ level = 'polite', children }: AriaLiveRegionProps) {
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (children && regionRef.current) {
      // 콘텐츠가 변경되면 스크린 리더에 알림
      const timeout = setTimeout(() => {
        if (regionRef.current) {
          regionRef.current.textContent = '';
          // 강제로 리렌더링하여 스크린 리더에 알림
          setTimeout(() => {
            if (regionRef.current && children) {
              regionRef.current.textContent = typeof children === 'string' ? children : '';
            }
          }, 100);
        }
      }, 100);

      return () => clearTimeout(timeout);
    }
  }, [children]);

  return (
    <div
      ref={regionRef}
      role="status"
      aria-live={level}
      aria-atomic="true"
      className="sr-only"
    >
      {children}
    </div>
  );
}

/**
 * 긴급한 알림을 위한 어설티브 라이브 영역
 */
export function AriaLiveAssertive({ children }: { children?: React.ReactNode }) {
  return <AriaLiveRegion level="assertive">{children}</AriaLiveRegion>;
}

/**
 * 일반적인 업데이트를 위한 폴라이트 라이브 영역
 */
export function AriaLivePolite({ children }: { children?: React.ReactNode }) {
  return <AriaLiveRegion level="polite">{children}</AriaLiveRegion>;
}

