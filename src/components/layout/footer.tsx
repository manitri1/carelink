'use client';

import Link from 'next/link';

const footerLinks = {
  legal: [
    { label: '이용약관', href: '/support/terms' },
    { label: '개인정보처리방침', href: '/support/privacy' },
    { label: '서비스 정책', href: '/support/policy' },
  ],
  support: [
    { label: '고객센터', href: '/support' },
    { label: 'FAQ', href: '/support/faq' },
    { label: '문의하기', href: '/support/contact' },
  ],
};

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t bg-background">
      <div className="container px-4 py-8 md:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* 서비스 정보 */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <span className="text-lg font-bold">C</span>
              </div>
              <span className="font-bold">CareLink</span>
            </div>
            <p className="text-sm text-muted-foreground">
              AI 기반 치매 실종 예방·구조 플랫폼
            </p>
            <p className="text-xs text-muted-foreground">
              실시간 위치 기반 보호 시스템으로 안전을 지킵니다.
            </p>
          </div>

          {/* 법적 고지 */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">법적 고지</h3>
            <ul className="space-y-2">
              {footerLinks.legal.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 고객 지원 */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold">고객 지원</h3>
            <ul className="space-y-2">
              {footerLinks.support.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-8">
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
            <p className="text-sm text-muted-foreground">
              © {currentYear} CareLink. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <Link
                href="/support/contact"
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                연락처
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

