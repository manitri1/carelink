'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { ChevronLeft, User, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '@/store/auth-store';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import type { Patient } from '@/lib/location/types';

const patientSchema = z.object({
  name: z.string().min(2, '이름은 최소 2자 이상이어야 합니다.'),
  age: z.number().min(0).max(150).optional().or(z.literal('')),
  gender: z.enum(['male', 'female', 'other']).optional(),
  diagnosis: z.string().optional(),
  emergencyContact: z.string().optional(),
  emergencyPhone: z.string().optional(),
});

type PatientFormData = z.infer<typeof patientSchema>;

const registrationChecklist = [
  {
    id: 'basic-info',
    label: '기본 정보 입력 완료',
    description: '이름, 나이, 성별 등 기본 정보를 모두 입력했습니다.',
  },
  {
    id: 'emergency-contact',
    label: '비상 연락처 등록',
    description: '비상 상황 시 연락할 수 있는 연락처를 등록했습니다.',
  },
  {
    id: 'diagnosis',
    label: '진단 정보 입력',
    description: '환자의 진단 정보를 입력했습니다. (선택사항)',
  },
  {
    id: 'device-setup',
    label: '기기 설정 준비',
    description: '위치 추적 기기 설정을 위한 준비를 완료했습니다.',
  },
];

export default function PatientRegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { token } = useAuthStore();
  const queryClient = useQueryClient();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    'basic-info': false,
    'emergency-contact': false,
    'diagnosis': false,
    'device-setup': false,
  });

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PatientFormData>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: '',
      age: undefined,
      gender: undefined,
      diagnosis: '',
      emergencyContact: '',
      emergencyPhone: '',
    },
  });

  const name = watch('name');
  const age = watch('age');
  const gender = watch('gender');
  const emergencyContact = watch('emergencyContact');
  const emergencyPhone = watch('emergencyPhone');
  const diagnosis = watch('diagnosis');

  useEffect(() => {
    setChecklist({
      'basic-info': (name?.length ?? 0) >= 2 && (age !== undefined || gender !== undefined),
      'emergency-contact': (emergencyContact?.length ?? 0) > 0 || (emergencyPhone?.length ?? 0) > 0,
      'diagnosis': (diagnosis?.length ?? 0) > 0,
      'device-setup': true,
    });
  }, [name, age, gender, emergencyContact, emergencyPhone, diagnosis]);

  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const onSubmit = async (data: PatientFormData) => {
    if (!token) {
      toast({
        title: '오류',
        description: '로그인이 필요합니다.',
        variant: 'destructive',
      });
      router.push('/auth/login');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        // 401 Unauthorized 응답 처리
        if (response.status === 401) {
          toast({
            title: '인증 오류',
            description: '로그인이 만료되었습니다. 다시 로그인해주세요.',
            variant: 'destructive',
          });
          router.push('/auth/login');
          return;
        }

        const error = await response.json();
        throw new Error(error.error || '환자 등록에 실패했습니다.');
      }

      const result = await response.json();
      
      // 환자 목록 쿼리 무효화하여 새로고침
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      
      toast({
        title: '등록 완료',
        description: '환자가 성공적으로 등록되었습니다.',
      });

      // 쿼리 무효화 후 약간의 지연을 두고 이동
      setTimeout(() => {
        router.push(`/caregiver?patient=${result.patient.id}`);
      }, 100);
    } catch (error) {
      toast({
        title: '등록 실패',
        description: error instanceof Error ? error.message : '환자 등록 중 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const completedCount = Object.values(checklist).filter(Boolean).length;
  const totalCount = registrationChecklist.length;

  return (
    <MainLayout showSidebar={true} showFooter={false}>
      <div className="container p-6 max-w-4xl">
        {/* 상단 헤더 */}
        <div className="mb-6">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-4 mb-4">
            <Avatar className="h-16 w-16">
              <AvatarFallback className="text-xl font-semibold">
                {getInitials(name || '')}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">환자 등록</h1>
              <p className="text-muted-foreground">
                새로운 환자 정보를 입력하고 등록하세요
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* 환자 정보 섹션 */}
          <Card>
            <CardHeader>
              <CardTitle>환자 정보</CardTitle>
              <CardDescription>
                환자의 기본 정보를 입력하세요
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">
                    이름 <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="name"
                    {...register('name')}
                    placeholder="환자 이름을 입력하세요"
                    className={errors.name ? 'border-destructive' : ''}
                  />
                  {errors.name && (
                    <p className="text-sm text-destructive">{errors.name.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age">나이</Label>
                  <Input
                    id="age"
                    type="number"
                    {...register('age', { valueAsNumber: true })}
                    placeholder="나이를 입력하세요"
                    className={errors.age ? 'border-destructive' : ''}
                  />
                  {errors.age && (
                    <p className="text-sm text-destructive">{errors.age.message}</p>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gender">성별</Label>
                <Select
                  value={watch('gender') || ''}
                  onValueChange={(value) =>
                    setValue('gender', value as 'male' | 'female' | 'other')
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="성별을 선택하세요" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">남성</SelectItem>
                    <SelectItem value="female">여성</SelectItem>
                    <SelectItem value="other">기타</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="diagnosis">진단명</Label>
                <Input
                  id="diagnosis"
                  {...register('diagnosis')}
                  placeholder="예: 알츠하이머 치매"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="emergencyContact">비상 연락처 이름</Label>
                  <Input
                    id="emergencyContact"
                    {...register('emergencyContact')}
                    placeholder="예: 김철수"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emergencyPhone">비상 연락처 전화번호</Label>
                  <Input
                    id="emergencyPhone"
                    {...register('emergencyPhone')}
                    placeholder="예: 010-1234-5678"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 등록 체크리스트 */}
          <Card>
            <CardHeader>
              <CardTitle>등록 확인 사항</CardTitle>
              <CardDescription>
                등록 전 확인 사항을 체크하세요 ({completedCount}/{totalCount})
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {registrationChecklist.map((item) => {
                const isChecked = checklist[item.id];
                return (
                  <div
                    key={item.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border transition-colors',
                      isChecked
                        ? 'bg-primary/5 border-primary/20'
                        : 'bg-muted/50 border-muted'
                    )}
                  >
                    <Checkbox
                      checked={isChecked}
                      disabled
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Label
                          htmlFor={item.id}
                          className={cn(
                            'font-medium cursor-pointer',
                            isChecked && 'text-primary'
                          )}
                        >
                          {item.label}
                        </Label>
                        {isChecked && (
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* 하단 버튼 */}
          <div className="flex gap-4 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSubmitting}
            >
              취소
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !name || name.length < 2}
              size="lg"
            >
              {isSubmitting ? '등록 중...' : '환자 등록'}
            </Button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}

