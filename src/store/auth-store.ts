'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthResponse, LoginRequest, RegisterRequest } from '@/lib/auth/types';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (credentials: LoginRequest) => {
        set({ isLoading: true, error: null });
        try {
          console.log('[AuthStore] 로그인 요청 시작:', credentials.email);
          
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(credentials),
          });

          console.log('[AuthStore] 응답 상태:', response.status, response.statusText);

          let data;
          try {
            data = await response.json();
            console.log('[AuthStore] 응답 데이터:', data);
          } catch (parseError) {
            console.error('[AuthStore] JSON 파싱 실패:', parseError);
            const text = await response.text();
            console.error('[AuthStore] 응답 텍스트:', text);
            throw new Error('서버 응답을 파싱할 수 없습니다.');
          }

          if (!response.ok) {
            const errorMessage = data.error || data.details || '로그인에 실패했습니다.';
            console.error('[AuthStore] 로그인 실패:', errorMessage);
            throw new Error(errorMessage);
          }

          const authData: AuthResponse = data;
          
          // 서버에서 쿠키를 설정했지만, 클라이언트에서도 백업으로 설정
          if (typeof document !== 'undefined') {
            document.cookie = `auth-token=${authData.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
            console.log('[AuthStore] 클라이언트 쿠키 저장 완료');
            // 쿠키가 제대로 설정되었는지 확인
            const cookieValue = document.cookie
              .split('; ')
              .find(row => row.startsWith('auth-token='))
              ?.split('=')[1];
            console.log('[AuthStore] 쿠키 확인:', cookieValue ? '설정됨' : '설정 안됨');
          }
          
          set({
            user: authData.user,
            token: authData.token,
            refreshToken: authData.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
          
          console.log('[AuthStore] 로그인 성공:', authData.user.email);
          
          // 쿠키가 설정될 시간을 주기 위해 약간의 지연
          await new Promise(resolve => setTimeout(resolve, 50));
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : '로그인 중 오류가 발생했습니다.';
          console.error('[AuthStore] 로그인 에러:', error);
          console.error('[AuthStore] 에러 메시지:', errorMessage);
          
          set({
            isLoading: false,
            error: errorMessage,
          });
          throw error;
        }
      },

      register: async (data: RegisterRequest) => {
        set({ isLoading: true, error: null });
        try {
          const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
          });

          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.error || '회원가입에 실패했습니다.');
          }

          const authData: AuthResponse = result;
          
          // 쿠키에 토큰 저장 (middleware에서 사용)
          if (typeof document !== 'undefined') {
            document.cookie = `auth-token=${authData.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
          }
          
          set({
            user: authData.user,
            token: authData.token,
            refreshToken: authData.refreshToken,
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } catch (error) {
          set({
            isLoading: false,
            error: error instanceof Error ? error.message : '회원가입 중 오류가 발생했습니다.',
          });
          throw error;
        }
      },

      logout: () => {
        // 쿠키에서 토큰 삭제
        if (typeof document !== 'undefined') {
          document.cookie = 'auth-token=; path=/; max-age=0';
        }
        
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          error: null,
        });
      },

      refreshAuth: async () => {
        const { refreshToken } = get();
        if (!refreshToken) {
          get().logout();
          return;
        }

        try {
          const response = await fetch('/api/auth/refresh', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refreshToken }),
          });

          const data = await response.json();

          if (!response.ok) {
            throw new Error('토큰 갱신에 실패했습니다.');
          }

          // 쿠키에 새 토큰 저장
          if (typeof document !== 'undefined') {
            document.cookie = `auth-token=${data.token}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;
          }
          
          set({
            token: data.token,
          });
        } catch (error) {
          get().logout();
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'auth-storage',
      // 개발 환경에서 localStorage 동기화 최적화
      skipHydration: false,
      // 상태 변경 시 즉시 저장하지 않고 디바운스
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      // 개발 환경에서만 추가 최적화
      ...(process.env.NODE_ENV === 'development' && {
        // 개발 중에는 덜 자주 저장
        merge: (persistedState: any, currentState: any) => ({
          ...currentState,
          ...persistedState,
          // 개발 중에는 isLoading과 error는 초기화
          isLoading: false,
          error: null,
        }),
      }),
    }
  )
);

