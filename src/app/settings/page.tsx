'use client';

import { useState } from 'react';
import { MainLayout } from '@/components/layout/main-layout';
import { AccountSettings } from '@/components/settings/account-settings';
import { SecuritySettings } from '@/components/settings/security-settings';
import { NotificationSettings } from '@/components/settings/notification-settings';
import { DeviceSettings } from '@/components/settings/device-settings';
import { PrivacySettings } from '@/components/settings/privacy-settings';
import { GeoFenceSettings } from '@/components/geofencing/geofence-settings';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Settings, Bell, Shield, User, Lock, Radio, Search, ChevronRight } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Breadcrumb } from '@/components/ui/breadcrumb';
import { cn } from '@/lib/utils';

type SettingsTab = 'list' | 'account' | 'security' | 'notifications' | 'devices' | 'geofence' | 'privacy';

const settingsItems = [
  {
    id: 'notifications' as const,
    title: '알림 설정',
    description: '이메일, SMS, 푸시 알림 설정을 관리하세요',
    icon: Bell,
    category: '알림',
  },
  {
    id: 'geofence' as const,
    title: '안전 구역 설정',
    description: 'Geo-fencing 경보 구역을 설정하고 관리하세요',
    icon: Shield,
    category: '보안',
  },
  {
    id: 'devices' as const,
    title: '기기 관리',
    description: '연결된 기기 및 SmartThings 연동을 관리하세요',
    icon: Radio,
    category: '기기',
  },
  {
    id: 'account' as const,
    title: '계정 관리',
    description: '이름, 이메일 등 기본 계정 정보를 관리하세요',
    icon: User,
    category: '계정',
  },
  {
    id: 'privacy' as const,
    title: '개인정보 설정',
    description: '개인정보 처리방침 및 데이터 관리 설정',
    icon: Lock,
    category: '개인정보',
  },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [currentTab, setCurrentTab] = useState<SettingsTab>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const categories = Array.from(new Set(settingsItems.map(item => item.category)));

  const filteredItems = settingsItems.filter(item => {
    const matchesSearch = item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getUserInitials = () => {
    if (!user?.name) return 'U';
    return user.name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getBreadcrumbItems = (): Array<{ label: string; href?: string }> => {
    if (currentTab === 'list') {
      return [{ label: '설정' }];
    }
    const tabLabels: Record<SettingsTab, string> = {
      list: '설정',
      account: '계정 관리',
      security: '보안 설정',
      notifications: '알림 설정',
      devices: '기기 관리',
      geofence: '안전 구역 설정',
      privacy: '개인정보 설정',
    };
    return [
      { label: '설정', href: '/settings' },
      { label: tabLabels[currentTab] },
    ];
  };

  if (currentTab !== 'list') {
    return (
      <MainLayout showSidebar={true} showFooter={false}>
        <div className="container p-6">
          <div className="mb-6">
            <Breadcrumb items={getBreadcrumbItems()} className="mb-4" />
            <div className="flex items-center gap-2 mb-2">
              <Settings className="h-6 w-6" />
              <h1 className="text-3xl font-bold tracking-tight">
                {getBreadcrumbItems()[1]?.label || '설정'}
              </h1>
            </div>
          </div>

          {currentTab === 'account' && <AccountSettings />}
          {currentTab === 'security' && <SecuritySettings />}
          {currentTab === 'notifications' && <NotificationSettings />}
          {currentTab === 'devices' && <DeviceSettings />}
          {currentTab === 'geofence' && <GeoFenceSettings />}
          {currentTab === 'privacy' && <PrivacySettings />}
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <div className="container p-6">
        <div className="mb-6">
          <Breadcrumb items={getBreadcrumbItems()} className="mb-4" />
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Settings className="h-6 w-6" />
              <h1 className="text-3xl font-bold tracking-tight">설정</h1>
            </div>
            <Avatar className="h-10 w-10">
              <AvatarFallback>{getUserInitials()}</AvatarFallback>
            </Avatar>
          </div>

          {/* 검색 바 */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="설정 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* 필터 칩 */}
          <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
            <button
              onClick={() => setSelectedCategory(null)}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                !selectedCategory
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80'
              )}
            >
              전체
            </button>
            {categories.map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
                  selectedCategory === category
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                )}
              >
                {category}
              </button>
            ))}
          </div>

          {/* 설정 카드 목록 */}
          <div className="space-y-4">
            {filteredItems.map((item) => {
              const Icon = item.icon;
              return (
                <Card
                  key={item.id}
                  className="cursor-pointer transition-shadow hover:shadow-md"
                  onClick={() => setCurrentTab(item.id)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                          <Icon className="h-6 w-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <CardTitle className="mb-1">{item.title}</CardTitle>
                          <CardDescription>{item.description}</CardDescription>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                  </CardHeader>
                </Card>
              );
            })}
          </div>

          {/* 보안 설정 (별도 표시) */}
          <div className="mt-6">
            <Card
              className="cursor-pointer transition-shadow hover:shadow-md"
              onClick={() => setCurrentTab('security')}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                      <Shield className="h-6 w-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="mb-1">보안 설정</CardTitle>
                      <CardDescription>비밀번호 변경 및 보안 옵션을 관리하세요</CardDescription>
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </div>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

