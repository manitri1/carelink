'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Filter } from 'lucide-react';
import { fetchGeofenceAlerts } from '@/lib/geofencing/alerts-api';
import { fetchEmergencyReports } from '@/lib/emergency/api';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';

interface EventLogTableProps {
  patientId: string | null;
}

type EventType = 'all' | 'geofence' | 'emergency' | 'ai';
type EventStatus = 'all' | 'active' | 'resolved';

export function EventLogTable({ patientId }: EventLogTableProps) {
  const [eventTypeFilter, setEventTypeFilter] = useState<EventType>('all');
  const [statusFilter, setStatusFilter] = useState<EventStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // 경보 데이터 조회
  const { data: alerts = [] } = useQuery({
    queryKey: ['geofence-alerts-log', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchGeofenceAlerts(patientId, undefined, 200);
    },
    enabled: !!patientId,
    refetchInterval: 10000,
  });

  // 긴급 신고 데이터 조회
  const { data: reports = [] } = useQuery({
    queryKey: ['emergency-reports-log', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchEmergencyReports(patientId, undefined, 200);
    },
    enabled: !!patientId,
    refetchInterval: 10000,
  });

  // 통합 이벤트 로그 생성
  const eventLogs = [
    ...alerts.map((alert) => ({
      id: `geofence-${alert.id}`,
      type: 'geofence' as const,
      service: 'Geo-fencing Service',
      status: alert.notificationSent ? 'resolved' : 'active' as const,
      title: `안전 구역 ${alert.alertType === 'exit' ? '이탈' : '진입'}`,
      description: `${alert.distance.toFixed(0)}m 거리`,
      timestamp: new Date(alert.timestamp),
      data: alert,
    })),
    ...reports.map((report) => ({
      id: `emergency-${report.id}`,
      type: 'emergency' as const,
      service: 'Emergency Service',
      status: report.status === 'completed' ? 'resolved' : 'active' as const,
      title: `긴급 신고: ${report.triggerType}`,
      description: report.description || `${report.status}`,
      timestamp: new Date(report.createdAt),
      data: report,
    })),
  ]
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
    .filter((event) => {
      if (eventTypeFilter !== 'all' && event.type !== eventTypeFilter) return false;
      if (statusFilter !== 'all' && event.status !== statusFilter) return false;
      if (searchQuery && !event.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge variant="destructive">활성</Badge>;
      case 'resolved':
        return <Badge variant="secondary">해결됨</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'geofence':
        return <Badge variant="outline">안전 구역</Badge>;
      case 'emergency':
        return <Badge variant="destructive">긴급 신고</Badge>;
      case 'ai':
        return <Badge variant="default">AI 예측</Badge>;
      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>이벤트 로그</CardTitle>
        <CardDescription>모든 마이크로서비스 이벤트를 시간순으로 확인하세요</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 필터 */}
        <div className="flex gap-2">
          <Select
            value={eventTypeFilter}
            onValueChange={(value: EventType) => setEventTypeFilter(value)}
          >
            <SelectTrigger className="w-[150px]">
              <Filter className="h-4 w-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 타입</SelectItem>
              <SelectItem value="geofence">안전 구역</SelectItem>
              <SelectItem value="emergency">긴급 신고</SelectItem>
              <SelectItem value="ai">AI 예측</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(value: EventStatus) => setStatusFilter(value)}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">모든 상태</SelectItem>
              <SelectItem value="active">활성</SelectItem>
              <SelectItem value="resolved">해결됨</SelectItem>
            </SelectContent>
          </Select>
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="이벤트 검색..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
          </div>
        </div>

        {/* 테이블 */}
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>시간</TableHead>
                <TableHead>타입</TableHead>
                <TableHead>서비스</TableHead>
                <TableHead>제목</TableHead>
                <TableHead>설명</TableHead>
                <TableHead>상태</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {eventLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    이벤트가 없습니다
                  </TableCell>
                </TableRow>
              ) : (
                eventLogs.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-mono text-xs">
                      {format(event.timestamp, 'yyyy-MM-dd HH:mm:ss', { locale: ko })}
                    </TableCell>
                    <TableCell>{getTypeBadge(event.type)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {event.service}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">{event.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {event.description}
                    </TableCell>
                    <TableCell>{getStatusBadge(event.status)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

