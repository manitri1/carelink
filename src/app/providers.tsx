// In Next.js, this file would be called: app/providers.tsx
'use client';

// Since QueryClientProvider relies on useContext under the hood, we have to put 'use client' on top
import {
  isServer,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth-store';

// JWT 토큰 만료 여부 확인 (클라이언트 사이드)
function isTokenExpired(token: string): boolean {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return true;
    
    const payload = JSON.parse(atob(parts[1]));
    const exp = payload.exp;
    
    if (!exp) return true;
    
    // exp는 초 단위이므로 밀리초로 변환
    const expirationTime = exp * 1000;
    const now = Date.now();
    
    // 만료 시간이 현재 시간보다 이전이면 만료됨
    return expirationTime < now;
  } catch (error) {
    // 파싱 실패 시 만료된 것으로 간주
    return true;
  }
}

// 쿠키 동기화 컴포넌트: localStorage의 토큰을 쿠키로 동기화
// 클라이언트 전용 컴포넌트로 서버에서는 렌더링하지 않음
function CookieSync() {
  const [mounted, setMounted] = useState(false);
  const { token, isAuthenticated, logout, refreshToken, refreshAuth } = useAuthStore();

  // 클라이언트에서만 마운트되도록 처리
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    // 클라이언트 사이드에서만 실행
    if (!mounted || typeof window === 'undefined') return;

    // 페이지 로드 시 즉시 확인
    const syncCookie = async () => {
      // 인증된 상태이고 토큰이 있으면 쿠키로 동기화
      if (isAuthenticated && token) {
        // 토큰 만료 확인
        if (isTokenExpired(token)) {
          console.log('[CookieSync] 토큰이 만료되었습니다. 갱신 시도...');
          
          // Refresh token이 있으면 갱신 시도
          if (refreshToken) {
            try {
              await refreshAuth();
              console.log('[CookieSync] 토큰 갱신 성공');
              return;
            } catch (error) {
              console.error('[CookieSync] 토큰 갱신 실패:', error);
              // 갱신 실패 시 로그아웃
              logout();
              document.cookie = 'auth-token=; path=/; max-age=0';
              return;
            }
          } else {
            // Refresh token이 없으면 로그아웃
            console.log('[CookieSync] Refresh token이 없습니다. 로그아웃 처리');
            logout();
            document.cookie = 'auth-token=; path=/; max-age=0';
            return;
          }
        }

        const existingCookie = document.cookie
          .split('; ')
          .find(row => row.startsWith('auth-token='))
          ?.split('=')[1];

        // 쿠키가 없거나 다르면 업데이트
        if (!existingCookie || existingCookie !== token) {
          document.cookie = `auth-token=${token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
          console.log('[CookieSync] 쿠키 동기화 완료');
        }
      }
    };

    // 즉시 실행
    syncCookie();
  }, [mounted, token, isAuthenticated, refreshToken, logout, refreshAuth]);

  // 페이지 로드 시 즉시 확인 (Zustand persist가 로드되기 전에 실행될 수 있음)
  useEffect(() => {
    if (!mounted || typeof window === 'undefined') return;

    // localStorage에서 직접 토큰 확인 (즉시 실행)
    const checkAndSync = async () => {
      try {
        const authStorage = localStorage.getItem('auth-storage');
        if (authStorage) {
          const parsed = JSON.parse(authStorage);
          const storedToken = parsed?.state?.token;
          const storedRefreshToken = parsed?.state?.refreshToken;
          
          if (storedToken && parsed?.state?.isAuthenticated) {
            // 토큰 만료 확인
            if (isTokenExpired(storedToken)) {
              console.log('[CookieSync] localStorage의 토큰이 만료되었습니다.');
              
              // Refresh token이 있으면 갱신 시도
              if (storedRefreshToken) {
                try {
                  await refreshAuth();
                  console.log('[CookieSync] 토큰 갱신 성공');
                  return;
                } catch (error) {
                  console.error('[CookieSync] 토큰 갱신 실패:', error);
                  // 갱신 실패 시 로그아웃
                  logout();
                  document.cookie = 'auth-token=; path=/; max-age=0';
                  return;
                }
              } else {
                // Refresh token이 없으면 로그아웃
                console.log('[CookieSync] Refresh token이 없습니다. 로그아웃 처리');
                logout();
                document.cookie = 'auth-token=; path=/; max-age=0';
                return;
              }
            }

            const existingCookie = document.cookie
              .split('; ')
              .find(row => row.startsWith('auth-token='))
              ?.split('=')[1];

            if (!existingCookie || existingCookie !== storedToken) {
              document.cookie = `auth-token=${storedToken}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
              console.log('[CookieSync] localStorage에서 쿠키 동기화 완료');
            }
          }
        }
      } catch (error) {
        // localStorage 읽기 실패는 무시
      }
    };

    // 즉시 실행 (지연 없이)
    checkAndSync();
    
    // 추가로 약간의 지연 후에도 한 번 더 확인 (Zustand persist가 완료될 시간을 줌)
    const timer1 = setTimeout(checkAndSync, 50);
    const timer2 = setTimeout(checkAndSync, 100);
    const timer3 = setTimeout(checkAndSync, 200);
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted]);

  // 서버에서는 아무것도 렌더링하지 않음
  if (!mounted) {
    return null;
  }

  return null;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // With SSR, we usually want to set some default staleTime
        // above 0 to avoid refetching immediately on the client
        staleTime: 60 * 1000,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined = undefined;

function getQueryClient() {
  if (isServer) {
    // Server: always make a new query client
    return makeQueryClient();
  } else {
    // Browser: make a new query client if we don't already have one
    // This is very important, so we don't re-make a new client if React
    // suspends during the initial render. This may not be needed if we
    // have a suspense boundary BELOW the creation of the query client
    if (!browserQueryClient) browserQueryClient = makeQueryClient();
    return browserQueryClient;
  }
}

export default function Providers({ children }: { children: React.ReactNode }) {
  // NOTE: Avoid useState when initializing the query client if you don't
  //       have a suspense boundary between this and the code that may
  //       suspend because React will throw away the client on the initial
  //       render if it suspends and there is no boundary
  const queryClient = getQueryClient();

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={queryClient}>
        <CookieSync />
        {children}
      </QueryClientProvider>
    </ThemeProvider>
  );
}
