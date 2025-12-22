'use client';

import { Topbar } from './topbar';
import { Sidebar } from './sidebar';
import { Footer } from './footer';
import { BottomNavigation } from './bottom-navigation';
import { SkipToMain } from '@/components/common/skip-link';
import { useAuthStore } from '@/store/auth-store';
import { cn } from '@/lib/utils';

interface MainLayoutProps {
  children: React.ReactNode;
  showSidebar?: boolean;
  showFooter?: boolean;
}

export function MainLayout({
  children,
  showSidebar = false,
  showFooter = true,
}: MainLayoutProps) {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="flex min-h-screen flex-col">
      <SkipToMain />
      <Topbar />
      <div className="flex flex-1">
        {showSidebar && isAuthenticated && (
          <aside className="hidden md:block" aria-label="주요 네비게이션">
            <Sidebar />
          </aside>
        )}
        <main 
          id="main-content" 
          className={cn('flex-1', isAuthenticated && 'pb-16 md:pb-0')}
          role="main"
          aria-label="메인 콘텐츠"
        >
          {children}
        </main>
      </div>
      {showFooter && <Footer />}
      {isAuthenticated && <BottomNavigation />}
    </div>
  );
}

