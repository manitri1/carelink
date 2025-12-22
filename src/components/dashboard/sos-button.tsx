'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { useAuthStore } from '@/store/auth-store';
import { useLatestLocation } from '@/hooks/use-location';

interface SOSButtonProps {
  patientId: string | null;
  className?: string;
}

export function SOSButton({ patientId, className }: SOSButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuthStore();
  const { data: latestLocation } = useLatestLocation(patientId);

  const handleSOSClick = () => {
    if (!patientId) {
      toast({
        title: '환자 선택 필요',
        description: '긴급 신고를 위해 환자를 선택해주세요.',
        variant: 'destructive',
      });
      return;
    }

    if (!latestLocation) {
      toast({
        title: '위치 정보 없음',
        description: '환자의 위치 정보가 없어 긴급 신고를 할 수 없습니다.',
        variant: 'destructive',
      });
      return;
    }

    setIsOpen(true);
  };

  const handleConfirm = async () => {
    if (!patientId || !user?.id || !latestLocation) {
      return;
    }

    setIsSubmitting(true);

    try {
      const emergencyServiceUrl = process.env.NEXT_PUBLIC_EMERGENCY_SERVICE_URL || 'http://localhost:3003';
      
      const response = await fetch(`${emergencyServiceUrl}/api/v1/reports`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId,
          userId: user.id,
          triggerType: 'manual',
          location: {
            latitude: latestLocation.latitude,
            longitude: latestLocation.longitude,
            accuracy: latestLocation.accuracy || 10,
          },
          description: '수동 긴급 신고',
        }),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(error.error || '긴급 신고 전송 실패');
      }

      const data = await response.json();

      toast({
        title: '긴급 신고 전송 완료',
        description: '관제센터에 긴급 신고가 전송되었습니다.',
      });

      setIsOpen(false);
    } catch (error) {
      console.error('[SOS Button] Error submitting emergency report:', error);
      toast({
        title: '긴급 신고 전송 실패',
        description: error instanceof Error ? error.message : '관제센터에 신고를 전송할 수 없습니다. 다시 시도해주세요.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Button
        onClick={handleSOSClick}
        size="lg"
        variant="destructive"
        className={`fixed bottom-8 right-8 z-50 h-16 w-16 rounded-full shadow-lg hover:shadow-xl transition-all ${className}`}
        disabled={!patientId || !latestLocation}
      >
        <AlertCircle className="h-8 w-8" />
      </Button>

      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>긴급 신고 전송</AlertDialogTitle>
            <AlertDialogDescription>
              관제센터에 긴급 신고를 전송하시겠습니까?
              <br />
              <br />
              현재 위치: {latestLocation?.latitude.toFixed(6)}, {latestLocation?.longitude.toFixed(6)}
              <br />
              신고가 전송되면 관제센터에서 즉시 대응합니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? '전송 중...' : '신고 전송'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

