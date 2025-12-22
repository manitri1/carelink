'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { MainLayout } from '@/components/layout/main-layout';
import { Lock, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { validatePassword } from '@/lib/auth/password';

const resetPasswordSchema = z
  .object({
    password: z.string().min(1, '비밀번호를 입력해주세요.'),
    confirmPassword: z.string().min(1, '비밀번호 확인을 입력해주세요.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: '비밀번호가 일치하지 않습니다.',
    path: ['confirmPassword'],
  });

type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    if (!tokenParam) {
      toast({
        title: '토큰이 없습니다',
        description: '유효한 비밀번호 재설정 링크가 아닙니다.',
        variant: 'destructive',
      });
      router.push('/auth/forgot-password');
    } else {
      setToken(tokenParam);
    }
  }, [searchParams, router, toast]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });

  const password = watch('password');

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      toast({
        title: '토큰이 없습니다',
        description: '유효한 비밀번호 재설정 링크가 아닙니다.',
        variant: 'destructive',
      });
      return;
    }

    // 비밀번호 유효성 검사
    const validation = validatePassword(data.password);
    if (!validation.isValid) {
      toast({
        title: '비밀번호가 요구사항을 만족하지 않습니다',
        description: validation.errors.join(', '),
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          password: data.password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '비밀번호 재설정 실패');
      }

      setIsSuccess(true);
      toast({
        title: '비밀번호 재설정 완료',
        description: '비밀번호가 성공적으로 재설정되었습니다.',
      });

      // 2초 후 로그인 페이지로 이동
      setTimeout(() => {
        router.push('/auth/login');
      }, 2000);
    } catch (error) {
      console.error('[ResetPasswordPage] 에러:', error);
      toast({
        title: '재설정 실패',
        description: error instanceof Error ? error.message : '비밀번호 재설정에 실패했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (isSuccess) {
    return (
      <MainLayout showSidebar={false} showFooter={false}>
        <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-100 p-4">
          <div className="w-full max-w-md space-y-8">
            <div className="flex flex-col items-center space-y-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-green-100 text-green-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">재설정 완료</h1>
              <p className="text-center text-muted-foreground">
                비밀번호가 성공적으로 재설정되었습니다.
                <br />
                로그인 페이지로 이동합니다.
              </p>
            </div>

            <div className="space-y-4">
              <Button
                className="w-full"
                asChild
              >
                <Link href="/auth/login">로그인하기</Link>
              </Button>
            </div>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!token) {
    return null;
  }

  return (
    <MainLayout showSidebar={false} showFooter={false}>
      <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-100 p-4">
        <div className="w-full max-w-md space-y-8">
          {/* 로고 영역 */}
          <div className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <span className="text-2xl font-bold">C</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">비밀번호 재설정</h1>
            <p className="text-center text-muted-foreground">
              새로운 비밀번호를 입력해주세요.
            </p>
          </div>

          {/* 비밀번호 재설정 폼 */}
          <div className="space-y-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">새 비밀번호</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="새 비밀번호를 입력하세요"
                    autoComplete="new-password"
                    {...register('password')}
                    className={cn(
                      'pl-10',
                      errors.password ? 'border-destructive' : ''
                    )}
                  />
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password.message}</p>
                )}
                {password && (
                  <PasswordRequirements password={password} />
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">비밀번호 확인</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="비밀번호를 다시 입력하세요"
                    autoComplete="new-password"
                    {...register('confirmPassword')}
                    className={cn(
                      'pl-10',
                      errors.confirmPassword ? 'border-destructive' : ''
                    )}
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading ? '재설정 중...' : '비밀번호 재설정'}
              </Button>
            </form>

            {/* 보조 액션 버튼 */}
            <div className="flex flex-col gap-3">
              <Button
                variant="ghost"
                className="w-full"
                asChild
              >
                <Link href="/auth/login">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  로그인으로 돌아가기
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

// 비밀번호 요구사항 표시 컴포넌트
function PasswordRequirements({ password }: { password: string }) {
  const validation = validatePassword(password);
  
  if (validation.isValid) {
    return (
      <div className="text-sm text-green-600 dark:text-green-400">
        ✓ 비밀번호가 요구사항을 만족합니다.
      </div>
    );
  }

  return (
    <div className="space-y-1 text-sm">
      <p className="text-muted-foreground">비밀번호 요구사항:</p>
      <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
        {validation.errors.map((error, index) => (
          <li key={index} className="text-destructive">{error}</li>
        ))}
      </ul>
    </div>
  );
}

