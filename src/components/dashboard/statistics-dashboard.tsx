'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Calendar, TrendingUp, AlertTriangle, Battery, Download } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { DateRangePicker } from './date-range-picker';
import { fetchGeofenceAlerts } from '@/lib/geofencing/alerts-api';
import { fetchEmergencyReports } from '@/lib/emergency/api';
import { useLocationHistory } from '@/hooks/use-location';
import type { LocationLog } from '@/lib/location/types';
import { useState, useMemo } from 'react';

interface StatisticsDashboardProps {
  patientId: string | null;
}

export function StatisticsDashboard({ patientId }: StatisticsDashboardProps) {
  const { data: locationHistory = [] } = useLocationHistory(patientId, 100);
  const [dateRange, setDateRange] = useState<{ start: Date; end: Date } | undefined>();

  // 경보 데이터 조회
  const { data: alerts = [] } = useQuery({
    queryKey: ['geofence-alerts-stats', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchGeofenceAlerts(patientId, undefined, 100);
    },
    enabled: !!patientId,
  });

  // 긴급 신고 데이터 조회
  const { data: reports = [] } = useQuery({
    queryKey: ['emergency-reports-stats', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchEmergencyReports(patientId);
    },
    enabled: !!patientId,
  });

  // 시간 범위 필터링
  const filteredLocationHistory = useMemo(() => {
    if (!dateRange) return locationHistory;
    return locationHistory.filter((loc) => {
      const timestamp = new Date(loc.timestamp);
      return timestamp >= dateRange.start && timestamp <= dateRange.end;
    });
  }, [locationHistory, dateRange]);

  // 일일 이동 패턴 데이터 생성
  const dailyMovementData = useMemo(() => {
    return filteredLocationHistory.reduce((acc, loc) => {
      const date = new Date(loc.timestamp).toLocaleDateString('ko-KR');
      if (!acc[date]) {
        acc[date] = { date, count: 0, distance: 0 };
      }
      acc[date].count++;
      return acc;
    }, {} as Record<string, { date: string; count: number; distance: number }>);
  }, [filteredLocationHistory]);

  const dailyMovementChart = Object.values(dailyMovementData).slice(-7);

  // 경보 발생 빈도 데이터
  const alertFrequencyData = alerts.reduce((acc, alert) => {
    const date = new Date(alert.timestamp).toLocaleDateString('ko-KR');
    if (!acc[date]) {
      acc[date] = { date, count: 0 };
    }
    acc[date].count++;
    return acc;
  }, {} as Record<string, { date: string; count: number }>);

  const alertFrequencyChart = Object.values(alertFrequencyData).slice(-7);

  // 배터리 상태 데이터
  const batteryData = useMemo(() => {
    return filteredLocationHistory
      .filter((loc) => loc.batteryLevel !== undefined)
      .slice(-10)
      .map((loc) => ({
        time: new Date(loc.timestamp).toLocaleTimeString('ko-KR', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        level: loc.batteryLevel || 0,
      }));
  }, [filteredLocationHistory]);

  // 데이터 내보내기 함수
  const handleExportCSV = () => {
    const csvData = filteredLocationHistory.map((loc) => ({
      시간: new Date(loc.timestamp).toLocaleString('ko-KR'),
      위도: loc.latitude,
      경도: loc.longitude,
      정확도: loc.accuracy || '',
      속도: loc.speed || '',
      배터리: loc.batteryLevel || '',
    }));

    const headers = Object.keys(csvData[0] || {}).join(',');
    const rows = csvData.map((row) => Object.values(row).join(','));
    const csv = [headers, ...rows].join('\n');

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `위치데이터_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                통계 대시보드
              </CardTitle>
              <CardDescription>환자의 활동 패턴 및 경보 통계</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <DateRangePicker
                startDate={dateRange?.start}
                endDate={dateRange?.end}
                onDateRangeChange={setDateRange}
              />
              <Button variant="outline" size="sm" onClick={handleExportCSV}>
                <Download className="h-4 w-4 mr-2" />
                CSV 내보내기
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="movement" className="space-y-4">
            <TabsList>
              <TabsTrigger value="movement">이동 패턴</TabsTrigger>
              <TabsTrigger value="alerts">경보 통계</TabsTrigger>
              <TabsTrigger value="battery">배터리</TabsTrigger>
            </TabsList>

            <TabsContent value="movement" className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  일일 이동 패턴 (최근 7일)
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={dailyMovementChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#2563eb"
                      name="위치 업데이트 횟수"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </TabsContent>

            <TabsContent value="alerts" className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  경보 발생 빈도 (최근 7일)
                </h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={alertFrequencyChart}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="count" fill="#dc2626" name="경보 발생 횟수" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{alerts.length}</p>
                      <p className="text-sm text-muted-foreground">전체 경보</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">
                        {alerts.filter((a) => a.alertType === 'exit').length}
                      </p>
                      <p className="text-sm text-muted-foreground">이탈 경보</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{reports.length}</p>
                      <p className="text-sm text-muted-foreground">긴급 신고</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="battery" className="space-y-4">
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Battery className="h-4 w-4" />
                  배터리 상태 (최근 10회)
                </h3>
                {batteryData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={batteryData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="level"
                        stroke="#10b981"
                        name="배터리 잔량 (%)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <p>배터리 데이터가 없습니다</p>
                  </div>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

