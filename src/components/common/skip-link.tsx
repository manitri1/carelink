'use client';

import Link from 'next/link';

interface SkipLinkProps {
  href: string;
  children: React.ReactNode;
}

/**
 * 스킵 링크 컴포넌트
 * 키보드 사용자가 메인 콘텐츠로 바로 이동할 수 있도록 함
 */
export function SkipLink({ href, children }: SkipLinkProps) {
  return (
    <Link href={href} className="skip-link">
      {children}
    </Link>
  );
}

/**
 * 기본 스킵 링크 (메인 콘텐츠로 이동)
 */
export function SkipToMain() {
  return <SkipLink href="#main-content">메인 콘텐츠로 건너뛰기</SkipLink>;
}

