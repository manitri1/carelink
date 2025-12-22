'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, XCircle, Info } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ko } from 'date-fns/locale';

export interface Alert {
  id: string;
  type: 'warning' | 'error' | 'info' | 'success';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
}

interface AlertPanelProps {
  alerts?: Alert[];
  maxItems?: number;
}

const alertIcons = {
  warning: AlertCircle,
  error: XCircle,
  info: Info,
  success: CheckCircle,
};

const alertColors = {
  warning: 'text-accent-500',
  error: 'text-destructive',
  info: 'text-primary',
  success: 'text-success-500',
};

export function AlertPanel({ alerts = [], maxItems = 5 }: AlertPanelProps) {
  const displayAlerts = alerts.slice(0, maxItems);

  if (displayAlerts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>알림</CardTitle>
          <CardDescription>현재 알림이 없습니다</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            <Info className="h-8 w-8 opacity-50" />
            <p className="ml-2">알림이 없습니다</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>알림</CardTitle>
        <CardDescription>최근 {displayAlerts.length}개의 알림</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {displayAlerts.map((alert) => {
            const Icon = alertIcons[alert.type];
            const colorClass = alertColors[alert.type];

            return (
              <div
                key={alert.id}
                className={`flex items-start gap-3 rounded-lg border p-3 ${
                  alert.read ? 'opacity-60' : 'bg-muted/50'
                }`}
              >
                <Icon className={`h-5 w-5 ${colorClass} mt-0.5`} />
                <div className="flex-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium">{alert.title}</p>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(alert.timestamp), {
                        addSuffix: true,
                        locale: ko,
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">{alert.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

