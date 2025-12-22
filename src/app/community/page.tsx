'use client';

import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare, Users, Bell } from 'lucide-react';

export default function CommunityPage() {
  return (
    <MainLayout showSidebar={true}>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">커뮤니티</h1>
          <p className="text-muted-foreground mt-2">
            지역 공조 네트워크와 안전 정보를 공유하세요.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-primary" />
                <CardTitle>지역 공조 네트워크</CardTitle>
              </div>
              <CardDescription>
                지역 내 보호자들과 정보를 공유하고 협력하세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                곧 제공될 예정입니다.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-primary" />
                <CardTitle>익명 제보 / 알림 공유</CardTitle>
              </div>
              <CardDescription>
                실종 정보와 발견 정보를 빠르게 공유하세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                곧 제공될 예정입니다.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                <CardTitle>안전 캠페인</CardTitle>
              </div>
              <CardDescription>
                지역 안전 캠페인에 참여하고 정보를 확인하세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                곧 제공될 예정입니다.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

