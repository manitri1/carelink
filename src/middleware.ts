import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import { canAccessRoute } from '@/lib/auth/rbac';
import { UserRole } from '@/lib/auth/types';

const publicRoutes = ['/', '/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password'];
const authRoutes = ['/auth/login', '/auth/register'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value || 
                request.headers.get('authorization')?.replace('Bearer ', '');

  // 디버깅 로그 (개발 환경)
  if (process.env.NODE_ENV === 'development') {
    console.log('[Middleware] 경로:', pathname);
    console.log('[Middleware] 토큰 존재:', !!token);
    if (token) {
      console.log('[Middleware] 토큰 길이:', token.length);
    } else {
      // 쿠키가 없을 때 모든 쿠키 확인
      const allCookies = request.cookies.getAll();
      console.log('[Middleware] 모든 쿠키:', allCookies.map(c => c.name));
      console.log('[Middleware] auth-token 쿠키:', request.cookies.get('auth-token')?.value || '없음');
    }
  }

  // 토큰이 있는 경우 검증
  if (token) {
    try {
      const payload = await verifyAccessToken(token);
      const userRole = payload.role as UserRole;
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[Middleware] 토큰 검증 성공:', payload.email);
      }

      // 로그인된 사용자가 홈 페이지 접속 시 대시보드로 리다이렉트
      if (pathname === '/') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // 인증 라우트 접근 시 대시보드로 리다이렉트
      if (authRoutes.includes(pathname)) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }

      // 권한 확인
      if (!canAccessRoute(userRole, pathname)) {
        if (process.env.NODE_ENV === 'development') {
          console.error('[Middleware] 권한 없음:', userRole, pathname);
        }
        return NextResponse.json(
          { error: '접근 권한이 없습니다.' },
          { status: 403 }
        );
      }
      
      if (process.env.NODE_ENV === 'development') {
        console.log('[Middleware] 권한 확인 통과:', userRole, pathname);
      }

      // 요청 헤더에 사용자 정보 추가
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-user-id', payload.userId);
      requestHeaders.set('x-user-role', payload.role);

      return NextResponse.next({
        request: {
          headers: requestHeaders,
        },
      });
    } catch (error) {
      // 토큰이 유효하지 않으면 쿠키 삭제하고 계속 진행
      if (process.env.NODE_ENV === 'development') {
        console.error('[Middleware] 토큰 검증 실패:', error instanceof Error ? error.message : error);
        console.error('[Middleware] 토큰 값:', token.substring(0, 20) + '...');
      }
      
      const response = NextResponse.next();
      response.cookies.delete('auth-token');
      
      // 공개 라우트는 통과 (쿠키만 삭제하고 페이지는 표시)
      if (publicRoutes.includes(pathname)) {
        return response;
      }
      
      // 인증이 필요한 라우트는 로그인 페이지로 리다이렉트
      // 단, API 라우트가 아닌 경우에만 리다이렉트
      if (!pathname.startsWith('/auth/') && !pathname.startsWith('/api/')) {
        const loginUrl = new URL('/auth/login', request.url);
        loginUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(loginUrl);
      }
      return response;
    }
  }

  // 토큰이 없는 경우
  // 공개 라우트는 통과
  if (publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // 인증이 필요한 라우트
  if (!pathname.startsWith('/auth/')) {
    const loginUrl = new URL('/auth/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
