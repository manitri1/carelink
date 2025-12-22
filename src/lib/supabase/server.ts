import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

// 서버 사이드 클라이언트 (서비스 역할 키 사용)
export function createServerClient() {
  // 환경 변수가 없으면 에러를 던지지 않고 더미 클라이언트 반환
  // (db.ts에서 인메모리 DB로 자동 전환됨)
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('[Supabase] 환경 변수가 설정되지 않았습니다. 인메모리 DB를 사용합니다.');
    // 더미 클라이언트 반환 (실제로는 사용되지 않음)
    return createClient('https://dummy.supabase.co', 'dummy-key', {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  if (supabaseServiceKey) {
    return createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  
  // 서비스 키가 없으면 익명 키 사용
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

// 클라이언트 사이드 쿠키를 사용하는 서버 클라이언트
export async function createServerClientWithCookies() {
  const cookieStore = await cookies();
  
  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: {
        getItem: (key: string) => {
          return cookieStore.get(key)?.value || null;
        },
        setItem: (key: string, value: string) => {
          cookieStore.set(key, value, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7 days
          });
        },
        removeItem: (key: string) => {
          cookieStore.delete(key);
        },
      },
    },
  });
}

