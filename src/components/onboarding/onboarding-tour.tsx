'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
// Progress 컴포넌트 대신 간단한 progress bar 사용
import { X, ArrowRight, ArrowLeft, CheckCircle2, Radio, Users, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  action?: {
    label: string;
    href: string;
  };
}

const onboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    title: 'CareLink에 오신 것을 환영합니다!',
    description: '실제 디바이스 없이도 시뮬레이션 모드로 바로 시작할 수 있습니다.',
    icon: CheckCircle2,
  },
  {
    id: 'patient',
    title: '1단계: 환자 등록',
    description: '보호할 환자 정보를 등록하세요. 이름, 나이, 주소 등 기본 정보를 입력합니다.',
    icon: Users,
    action: {
      label: '환자 등록하기',
      href: '/caregiver',
    },
  },
  {
    id: 'device',
    title: '2단계: 시뮬레이션 모드로 디바이스 연결 (권장)',
    description: '실제 디바이스 없이도 시뮬레이션 모드를 사용하여 앱의 모든 기능을 테스트할 수 있습니다. 나중에 실제 디바이스로 전환할 수 있습니다.',
    icon: Radio,
    action: {
      label: '디바이스 설정하기',
      href: '/settings',
    },
  },
  {
    id: 'geofence',
    title: '3단계: 안전 구역 설정',
    description: '환자가 머물러야 할 안전 구역을 설정하세요. 구역을 벗어나면 즉시 알림을 받을 수 있습니다.',
    icon: MapPin,
    action: {
      label: '안전 구역 설정하기',
      href: '/settings',
    },
  },
];

const STORAGE_KEY = 'carelink-onboarding-completed';

export function OnboardingTour() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(0);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem(STORAGE_KEY);
    if (!completed) {
      setIsOpen(true);
    }
  }, []);

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem(STORAGE_KEY, 'true');
    setIsOpen(false);
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleAction = (href: string) => {
    handleComplete();
    router.push(href);
  };

  if (!isOpen) return null;

  const step = onboardingSteps[currentStep];
  const Icon = step.icon;
  const progress = ((currentStep + 1) / onboardingSteps.length) * 100;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl">{step.title}</DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleSkip}
              className="h-6 w-6"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <DialogDescription className="text-base pt-2">
            {step.description}
          </DialogDescription>
        </DialogHeader>

        <CardContent className="py-6">
          <div className="flex flex-col items-center space-y-6">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <Icon className="h-8 w-8 text-primary" />
            </div>

            <div className="w-full space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  단계 {currentStep + 1} / {onboardingSteps.length}
                </span>
                <span className="text-muted-foreground">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {step.action && (
              <Button
                onClick={() => handleAction(step.action!.href)}
                className="w-full"
                size="lg"
              >
                {step.action.label}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </CardContent>

        <DialogFooter className="flex items-center justify-between sm:justify-between">
          <Button
            variant="ghost"
            onClick={handleSkip}
            className="sm:mr-auto"
          >
            건너뛰기
          </Button>
          <div className="flex gap-2">
            {currentStep > 0 && (
              <Button variant="outline" onClick={handlePrevious}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                이전
              </Button>
            )}
            <Button onClick={handleNext}>
              {currentStep === onboardingSteps.length - 1 ? '시작하기' : '다음'}
              {currentStep < onboardingSteps.length - 1 && (
                <ArrowRight className="ml-2 h-4 w-4" />
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

