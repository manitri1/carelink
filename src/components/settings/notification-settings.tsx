'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Bell, Smartphone, Mail, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface NotificationSettings {
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  geoFenceAlert: boolean;
  batteryLowAlert: boolean;
  abnormalMovementAlert: boolean;
}

export function NotificationSettings() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<NotificationSettings>({
    pushEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    geoFenceAlert: true,
    batteryLowAlert: true,
    abnormalMovementAlert: true,
  });

  const handleToggle = async (key: keyof NotificationSettings) => {
    const newValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: newValue }));

    try {
      // TODO: 실제 API 연동
      await new Promise((resolve) => setTimeout(resolve, 500));
      
      toast({
        title: '알림 설정 변경',
        description: '알림 설정이 업데이트되었습니다.',
      });
    } catch (error) {
      // 실패 시 롤백
      setSettings((prev) => ({ ...prev, [key]: !newValue }));
      toast({
        title: '설정 변경 실패',
        description: '알림 설정 변경에 실패했습니다.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          <CardTitle>알림 설정</CardTitle>
        </div>
        <CardDescription>
          알림 수신 방식을 설정할 수 있습니다.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 알림 채널 설정 */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold">알림 채널</h3>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Smartphone className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="push">푸시 알림</Label>
                <p className="text-xs text-muted-foreground">
                  앱 내 알림을 받습니다
                </p>
              </div>
            </div>
            <Switch
              id="push"
              checked={settings.pushEnabled}
              onCheckedChange={() => handleToggle('pushEnabled')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="email">이메일 알림</Label>
                <p className="text-xs text-muted-foreground">
                  이메일로 알림을 받습니다
                </p>
              </div>
            </div>
            <Switch
              id="email"
              checked={settings.emailEnabled}
              onCheckedChange={() => handleToggle('emailEnabled')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MessageSquare className="h-4 w-4 text-muted-foreground" />
              <div>
                <Label htmlFor="sms">SMS 알림</Label>
                <p className="text-xs text-muted-foreground">
                  문자 메시지로 알림을 받습니다
                </p>
              </div>
            </div>
            <Switch
              id="sms"
              checked={settings.smsEnabled}
              onCheckedChange={() => handleToggle('smsEnabled')}
            />
          </div>
        </div>

        {/* 알림 유형 설정 */}
        <div className="space-y-4 border-t pt-4">
          <h3 className="text-sm font-semibold">알림 유형</h3>
          
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="geoFence">Geo-fence 경보</Label>
              <p className="text-xs text-muted-foreground">
                안전 구역 이탈 시 알림
              </p>
            </div>
            <Switch
              id="geoFence"
              checked={settings.geoFenceAlert}
              onCheckedChange={() => handleToggle('geoFenceAlert')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="battery">배터리 부족 경보</Label>
              <p className="text-xs text-muted-foreground">
                배터리 잔량이 낮을 때 알림
              </p>
            </div>
            <Switch
              id="battery"
              checked={settings.batteryLowAlert}
              onCheckedChange={() => handleToggle('batteryLowAlert')}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="abnormal">이상 행동 감지 경보</Label>
              <p className="text-xs text-muted-foreground">
                AI가 이상 행동을 감지할 때 알림
              </p>
            </div>
            <Switch
              id="abnormal"
              checked={settings.abnormalMovementAlert}
              onCheckedChange={() => handleToggle('abnormalMovementAlert')}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

