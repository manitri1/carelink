'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Settings,
  HelpCircle,
  Shield,
  Radio,
  TestTube,
} from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/utils';
import { UserRole } from '@/lib/auth/types';
import { canAccessRoute } from '@/lib/auth/rbac';

const navigationItems = [
  {
    title: '대시보드',
    href: '/dashboard',
    icon: LayoutDashboard,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
  {
    title: '보호자 관리',
    href: '/caregiver',
    icon: Users,
    roles: [UserRole.CAREGIVER],
  },
  {
    title: '커뮤니티',
    href: '/community',
    icon: MessageSquare,
    roles: [UserRole.CAREGIVER, UserRole.USER],
  },
  {
    title: '디바이스 체크',
    href: '/device/check',
    icon: Radio,
    roles: [UserRole.CAREGIVER],
  },
  {
    title: '설정',
    href: '/settings',
    icon: Settings,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
  {
    title: '고객센터',
    href: '/support',
    icon: HelpCircle,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
  {
    title: '트래킹 테스트',
    href: '/tracking-test',
    icon: TestTube,
    roles: [UserRole.CAREGIVER],
  },
  {
    title: 'AI 서비스 테스트',
    href: '/admin/ai-service-test',
    icon: TestTube,
    roles: [UserRole.CAREGIVER],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated || !user) {
    return null;
  }

  const filteredItems = navigationItems.filter((item) => {
    if (!item.roles.includes(user.role)) {
      return false;
    }
    return canAccessRoute(user.role, item.href);
  });

  return (
    <aside className="flex h-full w-64 flex-col border-r bg-background">
      <div className="flex h-16 items-center border-b px-6">
        <Link href="/" className="flex items-center gap-2">
          <Image
            src="/logo-icon.svg"
            alt="CareLink"
            width={32}
            height={32}
            className="h-8 w-8"
            priority
          />
          <span className="font-bold">CareLink</span>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-4" aria-label="주요 네비게이션">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                isActive
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              {item.title}
            </Link>
          );
        })}
      </nav>

      {user.role === UserRole.OPERATOR && (
        <div className="border-t p-4">
          <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
            <Shield className="h-4 w-4 text-primary" />
            <span className="text-xs font-medium text-muted-foreground">
              관제요원 모드
            </span>
          </div>
        </div>
      )}
    </aside>
  );
}

