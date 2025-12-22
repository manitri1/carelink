'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Edit, Plus, Heart, FileText, Activity, MapPin, ChevronLeft } from 'lucide-react';
import { useLocationHistory } from '@/hooks/use-location';
import { useLatestLocation } from '@/hooks/use-location';
import { format } from 'date-fns';
import { ko } from 'date-fns/locale';
import type { Patient } from '@/lib/location/types';
import type { ActivityLog, CreateActivityLogRequest } from '@/lib/activity/types';
import { cn } from '@/lib/utils';

interface MobilePatientDetailProps {
  patient: Patient | null;
  onEdit: () => void;
  activityLogs?: ActivityLog[];
  onCreateActivityLog?: (request: CreateActivityLogRequest) => Promise<void>;
}

type FilterTab = 'all' | 'favorite' | 'recent' | 'important';

export function MobilePatientDetail({
  patient,
  onEdit,
  activityLogs = [],
  onCreateActivityLog,
}: MobilePatientDetailProps) {
  const router = useRouter();
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [isActivityFormOpen, setIsActivityFormOpen] = useState(false);
  const { data: latestLocation } = useLatestLocation(patient?.id || null);
  const { data: locationHistory } = useLocationHistory(patient?.id || null, 50);

  if (!patient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <p className="text-muted-foreground">환자를 선택해주세요</p>
        </CardContent>
      </Card>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getSummaryValue = () => {
    if (!locationHistory || locationHistory.length === 0) return '0';
    const totalDistance = locationHistory.reduce((acc, loc, index) => {
      if (index === 0) return 0;
      const prev = locationHistory[index - 1];
      const distance = Math.sqrt(
        Math.pow(loc.latitude - prev.latitude, 2) +
        Math.pow(loc.longitude - prev.longitude, 2)
      ) * 111;
      return acc + distance;
    }, 0);
    return totalDistance.toFixed(2);
  };

  const filteredActivityLogs = activityLogs.filter(() => {
    if (filterTab === 'all') return true;
    if (filterTab === 'favorite') return false;
    if (filterTab === 'recent') return true;
    if (filterTab === 'important') return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* 상단 헤더 */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="md:hidden"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-12 w-12">
            <AvatarFallback className="text-base font-semibold">
              {getInitials(patient.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <h2 className="text-xl font-bold">{patient.name}</h2>
            <p className="text-sm text-muted-foreground">
              {patient.age && `${patient.age}세`}
              {patient.gender && ` • ${patient.gender === 'male' ? '남성' : patient.gender === 'female' ? '여성' : '기타'}`}
            </p>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsActivityFormOpen(true)}
        >
          <Plus className="h-5 w-5" />
        </Button>
      </div>

      {/* 필터 탭 */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setFilterTab('all')}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
            filterTab === 'all'
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          전체
        </button>
        <button
          onClick={() => setFilterTab('favorite')}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors flex items-center gap-1',
            filterTab === 'favorite'
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          <Heart className="h-4 w-4" />
          중요
        </button>
        <button
          onClick={() => setFilterTab('recent')}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
            filterTab === 'recent'
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          최근
        </button>
        <button
          onClick={() => setFilterTab('important')}
          className={cn(
            'px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors',
            filterTab === 'important'
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-muted/80'
          )}
        >
          중요 활동
        </button>
      </div>

      {/* 요약 정보 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">활동 요약</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold mb-2">{getSummaryValue()} km</div>
          <CardDescription>
            총 이동 거리 (최근 {locationHistory?.length ?? 0}개 위치 기준)
          </CardDescription>
        </CardContent>
      </Card>

      {/* 확장 가능한 카드 */}
      <Accordion type="single" collapsible className="w-full space-y-2">
        <AccordionItem value="basic-info" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">기본 정보</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 pt-2">
              {patient.age && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">나이</span>
                  <span className="text-sm font-medium">{patient.age}세</span>
                </div>
              )}
              {patient.gender && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">성별</span>
                  <span className="text-sm font-medium">
                    {patient.gender === 'male' ? '남성' : patient.gender === 'female' ? '여성' : '기타'}
                  </span>
                </div>
              )}
              {patient.diagnosis && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">진단</span>
                  <span className="text-sm font-medium">{patient.diagnosis}</span>
                </div>
              )}
              {patient.emergencyContact && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">비상연락처</span>
                  <span className="text-sm font-medium">{patient.emergencyContact}</span>
                </div>
              )}
              {patient.emergencyPhone && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">비상전화</span>
                  <span className="text-sm font-medium">{patient.emergencyPhone}</span>
                </div>
              )}
              <div className="pt-2">
                <Button onClick={onEdit} variant="outline" size="sm" className="w-full">
                  <Edit className="h-4 w-4 mr-2" />
                  정보 수정
                </Button>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="location" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">위치 정보</span>
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-3 pt-2">
              {latestLocation ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">현재 위치</span>
                    <span className="text-sm font-medium">
                      {latestLocation.latitude.toFixed(4)}, {latestLocation.longitude.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">배터리</span>
                    <Badge variant={latestLocation.batteryLevel > 50 ? 'default' : 'destructive'}>
                      {latestLocation.batteryLevel}%
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">마지막 업데이트</span>
                    <span className="text-sm font-medium">
                      {format(new Date(latestLocation.timestamp), 'MM월 dd일 HH:mm', { locale: ko })}
                    </span>
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">위치 정보가 없습니다</p>
              )}
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="activity" className="border rounded-lg px-4">
          <AccordionTrigger className="hover:no-underline">
            <div className="flex items-center gap-3">
              <Activity className="h-5 w-5 text-muted-foreground" />
              <span className="font-medium">활동 로그</span>
              {filteredActivityLogs.length > 0 && (
                <Badge variant="secondary" className="ml-2">
                  {filteredActivityLogs.length}
                </Badge>
              )}
            </div>
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2 pt-2">
              {filteredActivityLogs.length === 0 ? (
                <p className="text-sm text-muted-foreground">활동 로그가 없습니다</p>
              ) : (
                filteredActivityLogs.slice(0, 5).map((log) => (
                  <div key={log.id} className="p-2 border rounded">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-sm font-medium">{log.activityType}</span>
                      <span className="text-xs text-muted-foreground">
                        {format(new Date(log.timestamp), 'MM/dd HH:mm', { locale: ko })}
                      </span>
                    </div>
                    {log.description && (
                      <p className="text-xs text-muted-foreground">{log.description}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}

