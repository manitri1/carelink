import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import Providers from './providers';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'CareLink - AI 기반 치매 실종 예방·구조 플랫폼',
  description: '실시간 위치 기반 보호 시스템으로 치매 환자의 실종을 사전에 예방하고, 실종 발생 시 신속한 구조를 지원하는 AI 중심의 통합 플랫폼',
  icons: {
    icon: '/favicon.svg',
    apple: '/logo-icon.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        {/* 페이지 로드 즉시 쿠키 동기화 및 토큰 만료 확인 스크립트 */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  // JWT 토큰 만료 확인 함수
                  function isTokenExpired(token) {
                    try {
                      const parts = token.split('.');
                      if (parts.length !== 3) return true;
                      const payload = JSON.parse(atob(parts[1]));
                      const exp = payload.exp;
                      if (!exp) return true;
                      return exp * 1000 < Date.now();
                    } catch (e) {
                      return true;
                    }
                  }

                  const authStorage = localStorage.getItem('auth-storage');
                  if (authStorage) {
                    const parsed = JSON.parse(authStorage);
                    const token = parsed?.state?.token;
                    
                    if (token && parsed?.state?.isAuthenticated) {
                      // 토큰 만료 확인
                      if (isTokenExpired(token)) {
                        console.log('[Layout Script] 토큰이 만료되었습니다.');
                        // 만료된 토큰은 쿠키에 설정하지 않음
                        document.cookie = 'auth-token=; path=/; max-age=0';
                        return;
                      }
                      
                      const existingCookie = document.cookie
                        .split('; ')
                        .find(row => row.startsWith('auth-token='))
                        ?.split('=')[1];
                      
                      if (!existingCookie || existingCookie !== token) {
                        document.cookie = 'auth-token=' + token + '; path=/; max-age=' + (7 * 24 * 60 * 60) + '; SameSite=Lax';
                      }
                    }
                  }
                } catch (e) {
                  // 무시
                }
              })();
            `,
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
