'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '@/store/auth-store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { MainLayout } from '@/components/layout/main-layout';
import { Mail, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toUserFriendlyError } from '@/lib/utils/error-handler';

const loginSchema = z.object({
  email: z.string().email('올바른 이메일 형식이 아닙니다.'),
  password: z.string().min(1, '비밀번호를 입력해주세요.'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { login, isLoading, error, clearError, isAuthenticated } = useAuthStore();
  const [loginAttempts, setLoginAttempts] = useState(0);

  // 이미 로그인된 사용자는 대시보드로 리다이렉트
  useEffect(() => {
    if (isAuthenticated) {
      console.log('[LoginPage] 이미 로그인된 사용자, 대시보드로 리다이렉트');
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    clearError();
    console.log('[LoginPage] 로그인 시도:', data.email);

    try {
      await login({
        email: data.email,
        password: data.password,
      });
      
      console.log('[LoginPage] 로그인 성공, 리다이렉트 준비');
      
      toast({
        title: '로그인 성공',
        description: '대시보드로 이동합니다.',
      });
      
      // 쿠키가 설정될 시간을 주기 위해 약간의 지연
      // 서버에서 쿠키를 설정했지만 브라우저에 반영되는데 시간이 필요할 수 있음
      setTimeout(() => {
        console.log('[LoginPage] 대시보드로 리다이렉트');
        // 쿠키 확인
        const cookieValue = document.cookie
          .split('; ')
          .find(row => row.startsWith('auth-token='))
          ?.split('=')[1];
        console.log('[LoginPage] 리다이렉트 전 쿠키 확인:', cookieValue ? '있음' : '없음');
        window.location.href = '/dashboard';
      }, 200);
    } catch (error) {
      console.error('[LoginPage] 로그인 실패:', error);
      const attempts = loginAttempts + 1;
      setLoginAttempts(attempts);

      const userFriendlyError = toUserFriendlyError(error);
      console.error('[LoginPage] 에러 메시지:', userFriendlyError.message);

      if (attempts >= 3) {
        toast({
          title: '로그인 실패',
          description: '로그인 시도 횟수를 초과했습니다. 계정이 잠금되었습니다.',
          variant: 'destructive',
        });
      } else {
        toast({
          title: '로그인 실패',
          description: userFriendlyError.message,
          variant: 'destructive',
          action: userFriendlyError.canRetry ? (
            <button
              onClick={() => {
                // 폼을 다시 제출할 수 있도록 처리
                const form = document.querySelector('form');
                if (form) {
                  form.requestSubmit();
                }
              }}
              className="text-xs underline"
            >
              다시 시도
            </button>
          ) : undefined,
        });
      }
    }
  };

  return (
    <MainLayout showSidebar={false} showFooter={false}>
      <div className="min-h-screen flex flex-col items-center justify-center bg-neutral-100 p-4">
        <div className="w-full max-w-md space-y-8">
          {/* 로고 영역 */}
          <div className="flex flex-col items-center space-y-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <span className="text-2xl font-bold">C</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight">CareLink</h1>
          </div>

          {/* 로그인 폼 */}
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

              <div className="space-y-2">
                <Label htmlFor="password" className="sr-only">비밀번호</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="비밀번호를 입력하세요"
                    autoComplete="current-password"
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
              </div>

              {error && (
                <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20">
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
                size="lg"
              >
                {isLoading ? '로그인 중...' : '로그인'}
              </Button>
            </form>

            {/* 보조 액션 버튼 */}
            <div className="flex flex-col gap-3">
              <Button
                variant="outline"
                className="w-full"
                asChild
              >
                <Link href="/auth/register">회원가입</Link>
              </Button>
              <Button
                variant="ghost"
                className="w-full"
                asChild
              >
                <Link href="/auth/forgot-password">비밀번호 찾기</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}

