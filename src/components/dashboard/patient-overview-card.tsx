'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ChevronRight } from 'lucide-react';
import type { Patient } from '@/lib/location/types';
import { useLatestLocation } from '@/hooks/use-location';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface PatientOverviewCardProps {
  patient: Patient;
  isSelected?: boolean;
  onClick: () => void;
  onViewDetails: () => void;
}

export function PatientOverviewCard({
  patient,
  isSelected,
  onClick,
  onViewDetails,
}: PatientOverviewCardProps) {
  const { data: latestLocation } = useLatestLocation(patient.id);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getLastSeenText = () => {
    if (!latestLocation?.timestamp) return '위치 정보 없음';
    try {
      return formatDistanceToNow(new Date(latestLocation.timestamp), {
        addSuffix: true,
        locale: ko,
      });
    } catch {
      return '위치 정보 없음';
    }
  };

  const getBatteryStatus = () => {
    const battery = latestLocation?.batteryLevel ?? 0;
    if (battery > 50) return { label: '정상', variant: 'default' as const };
    if (battery > 20) return { label: '주의', variant: 'secondary' as const };
    return { label: '낮음', variant: 'destructive' as const };
  };

  const batteryStatus = getBatteryStatus();

  return (
    <Card
      className={cn(
        'cursor-pointer transition-all hover:shadow-md',
        isSelected && 'border-primary bg-primary/5 shadow-md'
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <Avatar className="h-14 w-14">
            <AvatarFallback className="text-lg font-semibold">
              {getInitials(patient.name)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-lg truncate">{patient.name}</h3>
              <Badge variant={batteryStatus.variant} className="ml-2">
                {batteryStatus.label}
              </Badge>
            </div>
            
            <div className="space-y-1 text-sm text-muted-foreground">
              <div className="flex items-center gap-4">
                <span>배터리: {latestLocation?.batteryLevel ?? 0}%</span>
                <span>•</span>
                <span>{getLastSeenText()}</span>
              </div>
              {patient.age && (
                <div className="flex items-center gap-2">
                  <span>{patient.age}세</span>
                  {patient.gender && (
                    <>
                      <span>•</span>
                      <span>{patient.gender === 'male' ? '남성' : patient.gender === 'female' ? '여성' : '기타'}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              onViewDetails();
            }}
            className="ml-2"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

