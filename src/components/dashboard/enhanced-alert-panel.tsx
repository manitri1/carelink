'use client';

import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertCircle, XCircle, Info, CheckCircle, Filter, Search, CheckCircle2, Circle } from 'lucide-react';
import { STANDARD_ICONS, getIconSize } from '@/lib/design-system/icon-constants';
import { getPriorityColor as getPriorityColorUtil } from '@/lib/design-system/color-constants';
import { Checkbox } from '@/components/ui/checkbox';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { fetchGeofenceAlerts } from '@/lib/geofencing/alerts-api';
import { fetchEmergencyReports } from '@/lib/emergency/api';
import type { GeofenceAlert } from '@/lib/geofencing/alerts-api';
import type { EmergencyReport } from '@/lib/emergency/api';

interface UnifiedAlert {
  id: string;
  type: 'geofence' | 'emergency' | 'ai';
  priority: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  timestamp: Date;
  source: string;
  data: GeofenceAlert | EmergencyReport | any;
  read?: boolean;
}

interface EnhancedAlertPanelProps {
  patientId: string | null;
  maxItems?: number;
}

export function EnhancedAlertPanel({ patientId, maxItems = 10 }: EnhancedAlertPanelProps) {
  const [filter, setFilter] = useState<'all' | 'geofence' | 'emergency' | 'ai'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'high' | 'critical'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAlert, setSelectedAlert] = useState<UnifiedAlert | null>(null);
  const [readStatus, setReadStatus] = useState<Record<string, boolean>>({});
  const [showReadOnly, setShowReadOnly] = useState<'all' | 'unread' | 'read'>('all');
  const [groupByType, setGroupByType] = useState(false);

  // Geo-fence 경보 조회
  const { data: geofenceAlerts = [] } = useQuery<GeofenceAlert[]>({
    queryKey: ['geofence-alerts', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchGeofenceAlerts(patientId);
    },
    enabled: !!patientId,
    refetchInterval: 10000, // 10초마다 갱신
  });

  // 긴급 신고 조회
  const { data: emergencyReports = [] } = useQuery<EmergencyReport[]>({
    queryKey: ['emergency-reports', patientId],
    queryFn: () => {
      if (!patientId) return Promise.resolve([]);
      return fetchEmergencyReports(patientId);
    },
    enabled: !!patientId,
    refetchInterval: 10000,
  });

  // 통합 알림 생성
  const unifiedAlerts: UnifiedAlert[] = [
    ...geofenceAlerts.map((alert) => ({
      id: `geofence-${alert.id}`,
      type: 'geofence' as const,
      priority: alert.alertType === 'exit' ? 'high' : 'medium' as const,
      title: `안전 구역 ${alert.alertType === 'exit' ? '이탈' : '진입'}`,
      message: `${alert.distance.toFixed(0)}m 거리에서 감지됨`,
      timestamp: new Date(alert.timestamp),
      source: 'Geo-fencing Service',
      data: alert,
      read: readStatus[`geofence-${alert.id}`] || false,
    })),
    ...emergencyReports.map((report) => ({
      id: `emergency-${report.id}`,
      type: 'emergency' as const,
      priority: report.riskScore && report.riskScore >= 0.8 ? 'critical' : 'high' as const,
      title: `긴급 신고 ${report.status === 'submitted' ? '접수됨' : report.status}`,
      message: report.description || `${report.triggerType}에 의해 생성됨`,
      timestamp: new Date(report.createdAt),
      source: 'Emergency Service',
      data: report,
      read: readStatus[`emergency-${report.id}`] || false,
    })),
  ].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  const toggleReadStatus = (alertId: string) => {
    setReadStatus((prev) => ({
      ...prev,
      [alertId]: !prev[alertId],
    }));
  };

  // 필터링
  const filteredAlerts = unifiedAlerts.filter((alert) => {
    if (filter !== 'all' && alert.type !== filter) return false;
    if (priorityFilter !== 'all' && alert.priority !== priorityFilter && alert.priority !== 'critical') return false;
    if (searchQuery && !alert.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    if (showReadOnly === 'read' && !alert.read) return false;
    if (showReadOnly === 'unread' && alert.read) return false;
    return true;
  });

  // 그룹화
  const groupedAlerts = useMemo(() => {
    if (!groupByType) {
      return { all: filteredAlerts };
    }
    return filteredAlerts.reduce((acc, alert) => {
      if (!acc[alert.type]) {
        acc[alert.type] = [];
      }
      acc[alert.type].push(alert);
      return acc;
    }, {} as Record<string, UnifiedAlert[]>);
  }, [filteredAlerts, groupByType]);

  const displayAlerts = groupByType
    ? Object.values(groupedAlerts).flat().slice(0, maxItems)
    : filteredAlerts.slice(0, maxItems);


  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle id="alerts-title">실시간 알림</CardTitle>
              <CardDescription aria-labelledby="alerts-title">
                {filteredAlerts.length}개의 알림 ({unifiedAlerts.length}개 전체, 미읽음 {unifiedAlerts.filter(a => !a.read).length}개)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 필터 */}
          <div className="flex gap-2" role="group" aria-label="알림 필터">
            <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
              <SelectTrigger className="w-[140px]" aria-label="알림 타입 필터">
                <Filter className="h-4 w-4 mr-2" aria-hidden="true" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="geofence">안전 구역</SelectItem>
                <SelectItem value="emergency">긴급 신고</SelectItem>
                <SelectItem value="ai">AI 예측</SelectItem>
              </SelectContent>
            </Select>
            <Select value={priorityFilter} onValueChange={(value: any) => setPriorityFilter(value)}>
              <SelectTrigger className="w-[140px]" aria-label="우선순위 필터">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">모든 우선순위</SelectItem>
                <SelectItem value="high">높음 이상</SelectItem>
                <SelectItem value="critical">위험</SelectItem>
              </SelectContent>
            </Select>
            <Select value={showReadOnly} onValueChange={(value: any) => setShowReadOnly(value)}>
              <SelectTrigger className="w-[120px]" aria-label="읽음 상태 필터">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">전체</SelectItem>
                <SelectItem value="unread">미읽음</SelectItem>
                <SelectItem value="read">읽음</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant={groupByType ? 'default' : 'outline'}
              size="sm"
              onClick={() => setGroupByType(!groupByType)}
              aria-label={groupByType ? '그룹화 해제' : '알림 그룹화'}
              aria-pressed={groupByType}
            >
              그룹화
            </Button>
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                placeholder="알림 검색..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
                aria-label="알림 검색"
              />
            </div>
          </div>

          {/* 알림 목록 */}
          {displayAlerts.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground" role="status" aria-live="polite">
              <Info className="h-8 w-8 opacity-50" aria-hidden="true" />
              <p className="ml-2">알림이 없습니다</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[500px] overflow-y-auto" role="list" aria-label="알림 목록">
              {groupByType ? (
                Object.entries(groupedAlerts).map(([type, alerts]) => (
                  <div key={type} className="space-y-2">
                    <div className="flex items-center gap-2 px-2 py-1 bg-muted/50 rounded" role="group" aria-label={`${type === 'geofence' ? '안전 구역' : type === 'emergency' ? '긴급 신고' : 'AI 예측'} 알림 그룹`}>
                      <Badge variant="secondary" className="text-xs">
                        {type === 'geofence' ? '안전 구역' : type === 'emergency' ? '긴급 신고' : 'AI 예측'}
                      </Badge>
                      <span className="text-xs text-muted-foreground" aria-label={`${alerts.length}개의 알림`}>
                        {alerts.length}개
                      </span>
                    </div>
                    {alerts.slice(0, maxItems).map((alert) => (
                      <div key={alert.id} role="listitem">
                        <AlertItem
                          alert={alert}
                          onSelect={() => setSelectedAlert(alert)}
                          onToggleRead={() => toggleReadStatus(alert.id)}
                        />
                      </div>
                    ))}
                  </div>
                ))
              ) : (
                displayAlerts.map((alert) => (
                  <div key={alert.id} role="listitem">
                    <AlertItem
                      alert={alert}
                      onSelect={() => setSelectedAlert(alert)}
                      onToggleRead={() => toggleReadStatus(alert.id)}
                    />
                  </div>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 알림 상세 모달 */}
      <Dialog open={!!selectedAlert} onOpenChange={(open) => !open && setSelectedAlert(null)}>
        <DialogContent aria-labelledby="alert-dialog-title" aria-describedby="alert-dialog-description">
          <DialogHeader>
            <DialogTitle id="alert-dialog-title">{selectedAlert?.title}</DialogTitle>
            <DialogDescription id="alert-dialog-description">
              {selectedAlert?.message}
            </DialogDescription>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm" role="list">
                <div role="listitem">
                  <p className="text-muted-foreground" id="alert-priority-label">우선순위</p>
                  <p className="font-medium" aria-labelledby="alert-priority-label">
                    {selectedAlert.priority === 'critical' ? '위험' : 
                     selectedAlert.priority === 'high' ? '높음' : 
                     selectedAlert.priority === 'medium' ? '중간' : '낮음'}
                  </p>
                </div>
                <div role="listitem">
                  <p className="text-muted-foreground" id="alert-time-label">발생 시간</p>
                  <p className="font-medium" aria-labelledby="alert-time-label">
                    {selectedAlert.timestamp.toLocaleString('ko-KR')}
                  </p>
                </div>
                <div role="listitem">
                  <p className="text-muted-foreground" id="alert-source-label">소스</p>
                  <p className="font-medium" aria-labelledby="alert-source-label">{selectedAlert.source}</p>
                </div>
                <div role="listitem">
                  <p className="text-muted-foreground" id="alert-type-label">타입</p>
                  <p className="font-medium" aria-labelledby="alert-type-label">
                    {selectedAlert.type === 'geofence' ? '안전 구역' : 
                     selectedAlert.type === 'emergency' ? '긴급 신고' : 'AI 예측'}
                  </p>
                </div>
              </div>
              {selectedAlert.data && (
                <div className="border-t pt-4">
                  <p className="text-sm font-medium mb-2">상세 정보</p>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                    {JSON.stringify(selectedAlert.data, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

interface AlertItemProps {
  alert: UnifiedAlert;
  onSelect: () => void;
  onToggleRead: () => void;
}

const getPriorityIcon = (priority: string) => {
  switch (priority) {
    case 'critical':
      return STANDARD_ICONS.status.error;
    case 'high':
      return STANDARD_ICONS.status.warning;
    case 'medium':
      return STANDARD_ICONS.status.info;
    case 'low':
      return STANDARD_ICONS.status.success;
    default:
      return STANDARD_ICONS.status.info;
  }
};

const getPriorityColor = (priority: string) => {
  const priorityMap: Record<string, 'critical' | 'high' | 'medium' | 'low'> = {
    critical: 'critical',
    high: 'high',
    medium: 'medium',
    low: 'low',
  };
  
  const mappedPriority = priorityMap[priority] || 'medium';
  return getPriorityColorUtil(mappedPriority, 'icon');
};

function AlertItem({ alert, onSelect, onToggleRead }: AlertItemProps) {
  const Icon = getPriorityIcon(alert.priority);
  const colorClass = getPriorityColor(alert.priority);

  return (
    <div
      role="button"
      tabIndex={0}
      className={`flex items-start gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
        alert.read ? 'opacity-60' : 'bg-muted/30'
      }`}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      aria-label={`${alert.title}, ${alert.message}, ${alert.read ? '읽음' : '미읽음'}, 우선순위: ${alert.priority}`}
    >
      <div className="flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleRead();
          }}
          className="mt-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
          aria-label={alert.read ? '읽음 표시 해제' : '읽음 표시'}
          aria-pressed={alert.read}
        >
          {alert.read ? (
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          ) : (
            <Circle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </button>
        <Icon className={`h-5 w-5 ${colorClass}`} aria-hidden="true" />
      </div>
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className={`text-sm ${alert.read ? 'font-normal' : 'font-medium'}`}>{alert.title}</p>
            <Badge variant="outline" className="text-xs">
              {alert.source}
            </Badge>
            {!alert.read && (
              <Badge variant="default" className="text-xs h-4 px-1">
                새
              </Badge>
            )}
          </div>
          <span className="text-xs text-muted-foreground">
            {formatDistanceToNow(alert.timestamp, {
              addSuffix: true,
              locale: ko,
            })}
          </span>
        </div>
        <p className="text-xs text-muted-foreground">{alert.message}</p>
      </div>
    </div>
  );
}

