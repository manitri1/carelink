'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { MainLayout } from '@/components/layout/main-layout';
import { Mail, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

const forgotPasswordSchema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다.'),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: data.email }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || '비밀번호 재설정 요청 실패');
      }

      setIsSuccess(true);
      toast({
        title: '요청 완료',
        description: result.message || '이메일로 비밀번호 재설정 링크를 전송했습니다.',
      });

      // 개발 환경에서는 콘솔에 토큰이 출력되므로 사용자에게 안내
      if (process.env.NODE_ENV === 'development') {
        console.log('개발 환경: 서버 콘솔에서 비밀번호 재설정 토큰을 확인하세요.');
      }
    } catch (error) {
      console.error('[ForgotPasswordPage] 에러:', error);
      toast({
        title: '요청 실패',
        description: error instanceof Error ? error.message : '비밀번호 재설정 요청에 실패했습니다.',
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
                <Mail className="h-8 w-8" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight">이메일 확인</h1>
              <p className="text-center text-muted-foreground">
                비밀번호 재설정 링크를 이메일로 전송했습니다.
                <br />
                이메일을 확인하고 링크를 클릭하여 비밀번호를 재설정하세요.
              </p>
              {process.env.NODE_ENV === 'development' && (
                <div className="w-full p-4 bg-yellow-50 dark:bg-yellow-950/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <p className="text-sm text-yellow-900 dark:text-yellow-100">
                    <strong>개발 환경:</strong> 서버 콘솔에서 비밀번호 재설정 토큰을 확인하세요.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <Button
                variant="outline"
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
      </MainLayout>
    );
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
            <h1 className="text-3xl font-bold tracking-tight">비밀번호 찾기</h1>
            <p className="text-center text-muted-foreground">
              등록된 이메일 주소를 입력하시면
              <br />
              비밀번호 재설정 링크를 전송해드립니다.
            </p>
          </div>

          {/* 비밀번호 찾기 폼 */}
          <div className="space-y-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="sr-only">이메일</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="이메일을 입력하세요"
                    autoComplete="email"
                    {...register('email')}
                    className={cn(
                      'pl-10',
                      errors.email ? 'border-destructive' : ''
                    )}
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading ? '전송 중...' : '재설정 링크 전송'}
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

