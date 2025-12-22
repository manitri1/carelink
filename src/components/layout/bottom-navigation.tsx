'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Users, Settings, MessageSquare, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth-store';
import { UserRole } from '@/lib/auth/types';
import { canAccessRoute } from '@/lib/auth/rbac';

const navigationItems = [
  {
    href: '/dashboard',
    label: '대시보드',
    icon: LayoutDashboard,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
  {
    href: '/caregiver',
    label: '보호자',
    icon: Users,
    roles: [UserRole.CAREGIVER],
  },
  {
    href: '/community',
    label: '커뮤니티',
    icon: MessageSquare,
    roles: [UserRole.CAREGIVER, UserRole.USER],
  },
  {
    href: '/settings',
    label: '설정',
    icon: Settings,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
  {
    href: '/support',
    label: '고객센터',
    icon: HelpCircle,
    roles: [UserRole.CAREGIVER, UserRole.OPERATOR, UserRole.USER],
  },
];

export function BottomNavigation() {
  const pathname = usePathname();
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated || !user) {
    return null;
  }

  const filteredItems = navigationItems.filter((item) => {
    if (!item.roles.includes(user.role)) {
      return false;
    }
    return canAccessRoute(user.role, item.href);
  });

  if (filteredItems.length === 0) {
    return null;
  }

  // 최대 5개 항목만 표시
  const displayItems = filteredItems.slice(0, 5);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-background md:hidden">
      <div className="flex h-16 items-center justify-around">
        {displayItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname?.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors min-w-0 px-1 min-h-[44px] min-w-[44px]',
                isActive
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <Icon className={cn('h-5 w-5 flex-shrink-0', isActive && 'text-primary')} />
              <span className={cn('text-[10px] leading-tight text-center truncate w-full', isActive && 'font-medium')}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

