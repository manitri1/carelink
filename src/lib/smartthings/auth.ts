/**
 * SmartThings OAuth 2.0 인증 모듈
 */

import { getSmartThingsConfig } from './config';
import type { SmartThingsToken, SmartThingsOAuthConfig } from './types';

/**
 * OAuth 인증 URL 생성
 */
export function getAuthorizationUrl(state?: string): string {
  const config = getSmartThingsConfig();
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    scope: config.scope,
    ...(state && { state }),
  });
  
  return `${config.authorizationUrl}?${params.toString()}`;
}

/**
 * OAuth 인증 코드로 토큰 교환
 */
export async function exchangeCodeForToken(
  code: string
): Promise<SmartThingsToken> {
  const config = getSmartThingsConfig();
  
  try {
    const response = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: config.redirectUri,
      }),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `Token exchange failed: ${response.status} ${response.statusText}. ` +
        `Error: ${JSON.stringify(error)}`
      );
    }
    
    const data = await response.json();
    
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in * 1000)),
      tokenType: data.token_type || 'Bearer',
      scope: data.scope,
    };
  } catch (error) {
    console.error('[SmartThings Auth] Token exchange error:', error);
    throw error;
  }
}

/**
 * Refresh Token으로 Access Token 갱신
 */
export async function refreshAccessToken(
  refreshToken: string
): Promise<SmartThingsToken> {
  const config = getSmartThingsConfig();
  
  try {
    const response = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }),
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        `Token refresh failed: ${response.status} ${response.statusText}. ` +
        `Error: ${JSON.stringify(error)}`
      );
    }
    
    const data = await response.json();
    
    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken, // 새 refresh token이 없으면 기존 것 사용
      expiresAt: new Date(Date.now() + (data.expires_in * 1000)),
      tokenType: data.token_type || 'Bearer',
      scope: data.scope,
    };
  } catch (error) {
    console.error('[SmartThings Auth] Token refresh error:', error);
    throw error;
  }
}

/**
 * 토큰이 만료되었는지 확인
 */
export function isTokenExpired(token: SmartThingsToken): boolean {
  // 만료 5분 전에 갱신
  const bufferMs = 5 * 60 * 1000;
  return Date.now() >= token.expiresAt.getTime() - bufferMs;
}

