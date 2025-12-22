/**
 * SmartThings 토큰 저장 및 관리 (Supabase)
 */

import { createServerClient } from '@/lib/supabase/server';
import type { SmartThingsToken } from './types';

const TABLE_NAME = 'smartthings_tokens';

// 인메모리 DB 대체 (Supabase가 없을 경우)
const memoryTokens = new Map<string, SmartThingsToken>();

export interface SmartThingsTokenRecord {
  id: string;
  user_id: string;
  access_token: string; // 암호화된 토큰
  refresh_token: string; // 암호화된 토큰
  expires_at: string;
  token_type: string;
  scope?: string;
  created_at: string;
  updated_at: string;
}

/**
 * 사용자의 SmartThings 토큰 저장
 */
export async function saveSmartThingsToken(
  userId: string,
  token: SmartThingsToken
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  // Supabase가 없으면 인메모리 저장
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('[SmartThings DB] Supabase not configured, using in-memory storage');
    memoryTokens.set(userId, token);
    return;
  }
  
  const supabase = createServerClient();
  
  // TODO: 토큰 암호화 (실제 구현 시 crypto 모듈 사용)
  // 현재는 평문 저장 (보안 강화 필요)
  const encryptedAccessToken = token.accessToken;
  const encryptedRefreshToken = token.refreshToken;
  
  const { error } = await supabase
    .from(TABLE_NAME)
    .upsert({
      user_id: userId,
      access_token: encryptedAccessToken,
      refresh_token: encryptedRefreshToken,
      expires_at: token.expiresAt.toISOString(),
      token_type: token.tokenType,
      scope: token.scope,
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'user_id',
    });
  
  if (error) {
    console.error('[SmartThings DB] Token save error:', error);
    // Supabase 오류 시 인메모리로 폴백
    memoryTokens.set(userId, token);
    console.warn('[SmartThings DB] Fallback to in-memory storage');
  }
}

/**
 * 사용자의 SmartThings 토큰 조회
 */
export async function getSmartThingsToken(
  userId: string
): Promise<SmartThingsToken | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  // Supabase가 없으면 인메모리에서 조회
  if (!supabaseUrl || !supabaseAnonKey) {
    return memoryTokens.get(userId) || null;
  }
  
  const supabase = createServerClient();
  
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('*')
    .eq('user_id', userId)
    .single();
  
  if (error) {
    if (error.code === 'PGRST116') {
      // No rows returned - 인메모리에서도 확인
      return memoryTokens.get(userId) || null;
    }
    console.error('[SmartThings DB] Token fetch error:', error);
    // Supabase 오류 시 인메모리에서 조회
    return memoryTokens.get(userId) || null;
  }
  
  if (!data) {
    return memoryTokens.get(userId) || null;
  }
  
  // TODO: 토큰 복호화
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(data.expires_at),
    tokenType: data.token_type,
    scope: data.scope,
  };
}

/**
 * 사용자의 SmartThings 토큰 삭제
 */
export async function deleteSmartThingsToken(
  userId: string
): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  // 인메모리에서 삭제
  memoryTokens.delete(userId);
  
  // Supabase가 없으면 여기서 종료
  if (!supabaseUrl || !supabaseAnonKey) {
    return;
  }
  
  const supabase = createServerClient();
  
  const { error } = await supabase
    .from(TABLE_NAME)
    .delete()
    .eq('user_id', userId);
  
  if (error) {
    console.error('[SmartThings DB] Token delete error:', error);
    // 인메모리에서는 이미 삭제되었으므로 에러 무시
    console.warn('[SmartThings DB] Token deleted from memory only');
  }
}

/**
 * 토큰 업데이트
 */
export async function updateSmartThingsToken(
  userId: string,
  token: SmartThingsToken
): Promise<void> {
  await saveSmartThingsToken(userId, token);
}

