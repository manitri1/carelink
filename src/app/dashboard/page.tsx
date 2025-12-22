'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { MainLayout } from '@/components/layout/main-layout';
import { MapView } from '@/components/dashboard/map-view';
import { StatusCard } from '@/components/dashboard/status-card';
import { AlertPanel, type Alert } from '@/components/dashboard/alert-panel';
import { EnhancedAlertPanel } from '@/components/dashboard/enhanced-alert-panel';
import { AIPredictionCard } from '@/components/dashboard/ai-prediction-card';
import { StatisticsDashboard } from '@/components/dashboard/statistics-dashboard';
import { EventLogTable } from '@/components/dashboard/event-log-table';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePatients } from '@/hooks/use-patients';
import { useLatestLocation, useLocationHistory } from '@/hooks/use-location';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthStore } from '@/store/auth-store';
import { SOSButton } from '@/components/dashboard/sos-button';
import { PatientOverviewList } from '@/components/dashboard/patient-overview-list';
import { OnboardingTour } from '@/components/onboarding/onboarding-tour';
import { LoadingState } from '@/components/common/loading-state';
import { RefreshIndicator } from '@/components/common/refresh-indicator';
import { PullToRefresh } from '@/components/common/pull-to-refresh';
import { AriaLivePolite, AriaLiveAssertive } from '@/components/common/aria-live-region';
import { fetchGeofenceAlerts } from '@/lib/geofencing/alerts-api';

export default function DashboardPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading: authLoading } = useAuthStore();
  const { data: patients, isLoading: patientsLoading } = usePatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const { data: latestLocation, isLoading: locationLoading, dataUpdatedAt: locationUpdatedAt, refetch: refetchLocation } = useLatestLocation(
    selectedPatientId
  );
  // 위치 이력을 더 많이 조회하여 정확한 예측 가능하도록 함 (60개로 증가)
  const { data: locationHistory, dataUpdatedAt: historyUpdatedAt, refetch: refetchHistory } = useLocationHistory(selectedPatientId, 60);
  const [alerts, setAlerts] = useState<Alert[]>([]);

  // 인증 상태 확인 및 쿠키 동기화
  useEffect(() => {
    if (authLoading) return; // 인증 상태 로딩 중이면 대기

    // 인증되지 않은 경우 로그인 페이지로 리다이렉트
    if (!isAuthenticated) {
      console.log('[Dashboard] 인증되지 않은 사용자, 로그인 페이지로 리다이렉트');
      router.push('/auth/login?redirect=/dashboard');
      return;
    }

    // 인증된 경우 쿠키 동기화 확인
    if (isAuthenticated && typeof window !== 'undefined') {
      const cookieValue = document.cookie
        .split('; ')
        .find(row => row.startsWith('auth-token='))
        ?.split('=')[1];

      if (!cookieValue) {
        // 쿠키가 없으면 localStorage에서 토큰을 가져와 쿠키로 설정
        try {
          const authStorage = localStorage.getItem('auth-storage');
          if (authStorage) {
            const parsed = JSON.parse(authStorage);
            if (parsed?.state?.token) {
              document.cookie = `auth-token=${parsed.state.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
              console.log('[Dashboard] 쿠키 동기화 완료');
            }
          }
        } catch (error) {
          console.error('[Dashboard] 쿠키 동기화 실패:', error);
        }
      }
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (patients && patients.length > 0 && !selectedPatientId) {
      setSelectedPatientId(patients[0].id);
    }
  }, [patients, selectedPatientId]);

  // 최신 위치가 변경되면 locationHistory 자동 갱신
  useEffect(() => {
    if (latestLocation && selectedPatientId) {
      // 최신 위치가 변경되면 locationHistory를 갱신하여 실시간 업데이트
      refetchHistory();
    }
  }, [latestLocation?.id, latestLocation?.timestamp, selectedPatientId, refetchHistory]);

  useEffect(() => {
    // 실제 Geo-fencing 서비스에서 알림 데이터 가져오기
    // selectedPatientId가 null일 수 있으므로 항상 일관된 의존성 배열 사용
    if (!selectedPatientId) {
      setAlerts([]);
      return;
    }

    const loadAlerts = async () => {
      try {
        const geofenceAlerts = await fetchGeofenceAlerts(selectedPatientId);
        // GeofenceAlert를 Alert 형식으로 변환
        const convertedAlerts: Alert[] = geofenceAlerts.map(alert => ({
          id: alert.id,
          type: alert.alertType === 'exit' ? 'warning' : 'info',
          title: alert.alertType === 'exit' ? '지오펜스 이탈' : '지오펜스 진입',
          message: `${alert.distance.toFixed(0)}m 거리에서 감지됨`,
          timestamp: new Date(alert.timestamp),
          read: false,
        }));
        setAlerts(convertedAlerts);
      } catch (error) {
        console.error('[Dashboard] 알림 로드 실패:', error);
        // 에러 발생 시 빈 배열 설정 (서비스가 실행되지 않을 수 있음)
        setAlerts([]);
      }
    };

    loadAlerts();
  }, [selectedPatientId]);

  const selectedPatient = patients?.find((p) => p.id === selectedPatientId);

  // 애니메이션 variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  const cardVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  // 인증 로딩 중이거나 인증되지 않은 경우 로딩 표시
  if (authLoading || !isAuthenticated) {
    return (
      <MainLayout showSidebar={true} showFooter={false}>
        <div className="flex h-screen items-center justify-center">
          <Skeleton className="h-8 w-32" />
        </div>
      </MainLayout>
    );
  }

  const handleRefresh = async () => {
    await refetchLocation();
    await refetchHistory();
  };

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <OnboardingTour />
      {/* ARIA 라이브 영역: 동적 콘텐츠 업데이트 알림 */}
      <AriaLivePolite>
        {locationLoading ? '위치 정보를 불러오는 중입니다' : latestLocation ? '위치 정보가 업데이트되었습니다' : ''}
      </AriaLivePolite>
      <AriaLiveAssertive>
        {alerts.length > 0 ? `새로운 경보 ${alerts.length}개가 있습니다` : ''}
      </AriaLiveAssertive>
      <PullToRefresh onRefresh={handleRefresh} disabled={locationLoading}>
        <motion.div
          className="flex h-[calc(100vh-4rem)] flex-col"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <div className="container flex-1 space-y-6 p-6">
            <motion.div
              className="flex items-center justify-between"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              <motion.div variants={itemVariants} className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h1 className="text-3xl font-bold tracking-tight">대시보드</h1>
                  <RefreshIndicator
                    lastUpdated={locationUpdatedAt ? new Date(locationUpdatedAt) : null}
                    isRefreshing={locationLoading}
                    onRefresh={() => {
                      refetchLocation();
                      refetchHistory();
                    }}
                    autoRefreshInterval={5}
                    showBadge={true}
                  />
                </div>
                <p className="text-muted-foreground">
                  환자의 상태, 위치, 경보를 한눈에 확인하세요
                </p>
              </motion.div>
              {patients && patients.length > 0 && (
                <motion.div variants={itemVariants}>
                  <Select
                    value={selectedPatientId || ''}
                    onValueChange={setSelectedPatientId}
                  >
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="환자 선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {patients.map((patient) => (
                        <SelectItem key={patient.id} value={patient.id}>
                          {patient.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </motion.div>
              )}
            </motion.div>

            {/* 상태 카드 */}
            {locationLoading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i}>
                    <CardHeader>
                      <Skeleton className="h-4 w-24" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-full mb-2" />
                      <Skeleton className="h-4 w-32" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
              >
                <StatusCard
                  location={latestLocation || undefined}
                  batteryLevel={latestLocation?.batteryLevel}
                  alertCount={alerts.length}
                />
              </motion.div>
            )}

            {/* AI 예측 카드 */}
            {selectedPatientId && locationHistory && locationHistory.length > 0 && (
              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                transition={{ delay: 0.2 }}
              >
                <AIPredictionCard
                  patientId={selectedPatientId}
                  locationHistory={locationHistory}
                />
              </motion.div>
            )}

            {/* 메인 콘텐츠 영역 */}
            <motion.div
              variants={cardVariants}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.3 }}
            >
              <Tabs defaultValue="overview" className="space-y-4">
                <TabsList>
                  <TabsTrigger value="overview">환자 개요</TabsTrigger>
                  <TabsTrigger value="monitoring">모니터링</TabsTrigger>
                  <TabsTrigger value="statistics">통계</TabsTrigger>
                  <TabsTrigger value="events">이벤트 로그</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                  <PatientOverviewList
                    selectedPatientId={selectedPatientId}
                    onSelectPatient={setSelectedPatientId}
                    onViewDetails={(patientId) => {
                      router.push(`/caregiver?patient=${patientId}`);
                    }}
                  />
                </TabsContent>

                <TabsContent value="monitoring" className="space-y-4">
                  {/* 모바일: 탭으로 전환 */}
                  <div className="md:hidden">
                    <Tabs defaultValue="map" className="space-y-4">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="map">지도</TabsTrigger>
                        <TabsTrigger value="alerts">알림</TabsTrigger>
                      </TabsList>
                      <TabsContent value="map" className="mt-0">
                        <Card className="h-[400px]">
                          <CardHeader>
                            <CardTitle>실시간 위치 모니터링</CardTitle>
                            <CardDescription>
                              {selectedPatient
                                ? `${selectedPatient.name}님의 현재 위치와 이동 경로를 확인하세요`
                                : '환자의 현재 위치와 이동 경로를 확인하세요'}
                            </CardDescription>
                          </CardHeader>
                          <CardContent className="h-[300px] p-0">
                            {locationLoading ? (
                              <LoadingState
                                message="위치 정보를 불러오는 중..."
                                className="h-full"
                              />
                            ) : latestLocation ? (
                              <MapView
                                location={latestLocation}
                                locations={locationHistory || []}
                                height="100%"
                                maxPoints={500}
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center text-muted-foreground">
                                <div className="text-center">
                                  <p className="mb-2">위치 정보가 없습니다</p>
                                  <p className="text-sm">
                                    {selectedPatient
                                      ? '환자의 위치 데이터를 기다리는 중입니다 (5초마다 자동 갱신)'
                                      : '환자를 선택해주세요'}
                                  </p>
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </TabsContent>
                      <TabsContent value="alerts" className="mt-0">
                        <EnhancedAlertPanel patientId={selectedPatientId} alerts={alerts} />
                      </TabsContent>
                    </Tabs>
                  </div>

                  {/* 데스크탑: 병렬 레이아웃 */}
                  <div className="hidden md:grid gap-6 lg:grid-cols-3">
                    {/* 지도 영역 (75%) */}
                    <Card className="lg:col-span-2 h-[600px]">
                      <CardHeader>
                        <CardTitle>실시간 위치 모니터링</CardTitle>
                        <CardDescription>
                          {selectedPatient
                            ? `${selectedPatient.name}님의 현재 위치와 이동 경로를 확인하세요`
                            : '환자의 현재 위치와 이동 경로를 확인하세요'}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="h-[500px] p-0">
                        {locationLoading ? (
                          <LoadingState
                            message="위치 정보를 불러오는 중..."
                            className="h-full"
                          />
                        ) : latestLocation ? (
                          <MapView
                            location={latestLocation}
                            locations={locationHistory || []}
                            height="100%"
                            maxPoints={500}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            <div className="text-center">
                              <p className="mb-2">위치 정보가 없습니다</p>
                              <p className="text-sm">
                                {selectedPatient
                                  ? '환자의 위치 데이터를 기다리는 중입니다 (5초마다 자동 갱신)'
                                  : '환자를 선택해주세요'}
                              </p>
                              {selectedPatient && (
                                <p className="text-xs mt-2 text-muted-foreground">
                                  디바이스 체크 페이지에서 위치 테스트를 실행하세요
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* 알림 패널 (25%) */}
                    <div className="lg:col-span-1">
                      <EnhancedAlertPanel patientId={selectedPatientId} maxItems={10} />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="statistics" className="space-y-4">
                  {selectedPatientId ? (
                    <StatisticsDashboard patientId={selectedPatientId} />
                  ) : (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center text-muted-foreground py-8">
                          환자를 선택해주세요
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>

                <TabsContent value="events" className="space-y-4">
                  {selectedPatientId ? (
                    <EventLogTable patientId={selectedPatientId} />
                  ) : (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="text-center text-muted-foreground py-8">
                          환자를 선택해주세요
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </TabsContent>
              </Tabs>
            </motion.div>
          </div>
        </motion.div>
      </PullToRefresh>
      <SOSButton patientId={selectedPatientId} />
    </MainLayout>
  );
}
