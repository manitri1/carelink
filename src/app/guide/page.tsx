'use client';

import { MainLayout } from '@/components/layout/main-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BookOpen, PlayCircle, Image as ImageIcon, CheckCircle2 } from 'lucide-react';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';

const guideSections = [
  {
    id: 'getting-started',
    title: '시작하기',
    icon: PlayCircle,
    steps: [
      {
        title: '1. 계정 생성',
        description: 'CareLink에 가입하고 로그인합니다.',
        image: '/guide/step1.png', // 실제 이미지 경로로 교체 필요
      },
      {
        title: '2. 환자 등록',
        description: '보호할 환자 정보를 등록합니다.',
        image: '/guide/step2.png',
      },
      {
        title: '3. 시뮬레이션 모드로 시작',
        description: '실제 디바이스 없이 시뮬레이션 모드로 기능을 테스트합니다.',
        image: '/guide/step3.png',
      },
      {
        title: '4. 디바이스 연결',
        description: 'Smart Tag2 또는 Traccar 디바이스를 연결합니다 (선택사항).',
        image: '/guide/step4.png',
      },
    ],
  },
  {
    id: 'device-setup',
    title: '디바이스 설정',
    icon: STANDARD_ICONS.navigation.device,
    steps: [
      {
        title: '시뮬레이션 모드 설정',
        description: '설정 > 기기 추가 > 시뮬레이션 모드 선택',
        image: '/guide/device-sim.png',
      },
      {
        title: 'Smart Tag2 연결',
        description: '삼성 스마트싱스 연동 후 기기 ID 입력',
        image: '/guide/device-smarttag.png',
      },
      {
        title: 'Traccar 서버 연결',
        description: 'Traccar 서버의 기기 ID 입력',
        image: '/guide/device-traccar.png',
      },
    ],
  },
  {
    id: 'geofence',
    title: '안전 구역 설정',
    icon: STANDARD_ICONS.device.location,
    steps: [
      {
        title: '안전 구역 추가',
        description: '설정 > 안전 구역 > 안전 구역 추가',
        image: '/guide/geofence-add.png',
      },
      {
        title: '위치 선택',
        description: '지도에서 안전 구역의 중심 위치를 선택합니다.',
        image: '/guide/geofence-location.png',
      },
      {
        title: '반경 설정',
        description: '안전 구역의 반경을 미터 단위로 설정합니다.',
        image: '/guide/geofence-radius.png',
      },
      {
        title: '경보 유형 선택',
        description: '이탈 또는 진입 시 경보 발생 여부를 설정합니다.',
        image: '/guide/geofence-alert.png',
      },
    ],
  },
  {
    id: 'monitoring',
    title: '모니터링',
    icon: STANDARD_ICONS.navigation.dashboard,
    steps: [
      {
        title: '대시보드 확인',
        description: '대시보드에서 환자의 현재 위치와 상태를 확인합니다.',
        image: '/guide/monitoring-dashboard.png',
      },
      {
        title: '위치 히스토리',
        description: '과거 위치 기록을 지도에서 확인할 수 있습니다.',
        image: '/guide/monitoring-history.png',
      },
      {
        title: '통계 확인',
        description: '통계 탭에서 이동 패턴과 활동 통계를 확인합니다.',
        image: '/guide/monitoring-stats.png',
      },
    ],
  },
];

export default function GuidePage() {
  return (
    <MainLayout showSidebar={true}>
      <div className="container py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <STANDARD_ICONS.ui.calendar className={getIconSize('lg')} />
            사용 가이드
          </h1>
          <p className="text-muted-foreground mt-2">
            CareLink 사용 방법을 단계별로 안내합니다.
          </p>
        </div>

        <Tabs defaultValue="getting-started" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-4">
            {guideSections.map((section) => {
              const Icon = section.icon;
              return (
                <TabsTrigger key={section.id} value={section.id} className="flex items-center gap-2">
                  <Icon className={getIconSize('sm')} />
                  <span className="hidden sm:inline">{section.title}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>

          {guideSections.map((section) => (
            <TabsContent key={section.id} value={section.id} className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {typeof section.icon === 'function' ? (
                      <section.icon className={getIconSize('md')} />
                    ) : (
                      <section.icon className={getIconSize('md')} />
                    )}
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {section.steps.map((step, index) => (
                      <div key={index} className="flex gap-4">
                        <div className="flex-shrink-0">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <CheckCircle2 className="h-5 w-5 text-primary" />
                          </div>
                        </div>
                        <div className="flex-1 space-y-2">
                          <h3 className="font-semibold">{step.title}</h3>
                          <p className="text-sm text-muted-foreground">{step.description}</p>
                          {step.image && (
                            <div className="mt-4 rounded-lg border bg-muted p-4">
                              <p className="text-xs text-muted-foreground mb-2">
                                스크린샷 예시 (이미지 경로: {step.image})
                              </p>
                              <div className="aspect-video bg-muted/50 rounded flex items-center justify-center">
                                <ImageIcon className="h-12 w-12 text-muted-foreground" />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* 비디오 튜토리얼 섹션 */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PlayCircle className={getIconSize('md')} />
              비디오 튜토리얼
            </CardTitle>
            <CardDescription>
              동영상으로 CareLink 사용법을 확인하세요.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-lg border bg-muted p-4">
                <h4 className="font-semibold mb-2">기본 사용법</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  CareLink 시작하기와 기본 기능 사용법
                </p>
                <div className="aspect-video bg-muted/50 rounded flex items-center justify-center">
                  <PlayCircle className="h-12 w-12 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  비디오 링크를 추가하세요
                </p>
              </div>
              <div className="rounded-lg border bg-muted p-4">
                <h4 className="font-semibold mb-2">고급 기능</h4>
                <p className="text-sm text-muted-foreground mb-4">
                  안전 구역 설정 및 경보 관리
                </p>
                <div className="aspect-video bg-muted/50 rounded flex items-center justify-center">
                  <PlayCircle className="h-12 w-12 text-muted-foreground" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  비디오 링크를 추가하세요
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}

