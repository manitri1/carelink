'use client';

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Shield, FileText, ExternalLink } from 'lucide-react';

const privacyLinks = [
  {
    title: '개인정보 처리방침',
    href: '/support/privacy',
    description: '개인정보 수집 및 이용에 대한 안내',
  },
  {
    title: '이용약관',
    href: '/support/terms',
    description: '서비스 이용 약관 및 정책',
  },
  {
    title: '서비스 정책',
    href: '/support/policy',
    description: '서비스 운영 정책 및 가이드라인',
  },
];

export function PrivacySettings() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          <CardTitle>개인정보 보호</CardTitle>
        </div>
        <CardDescription>
          개인정보 보호 및 서비스 정책을 확인하세요.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {privacyLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center justify-between rounded-lg border p-4 transition-colors hover:bg-muted"
            >
              <div className="flex items-center gap-3">
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{link.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {link.description}
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

