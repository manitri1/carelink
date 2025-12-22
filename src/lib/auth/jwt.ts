import { SignJWT, jwtVerify } from 'jose';
import type { AuthTokenPayload } from './types';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key-change-in-production';
const JWT_EXPIRES_IN = '10m';
const JWT_REFRESH_EXPIRES_IN = '7d';

// jose는 TextEncoder를 사용하여 시크릿을 Uint8Array로 변환해야 함
function getSecretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret);
}

// 개발 환경에서 JWT_SECRET 로드 확인
if (process.env.NODE_ENV === 'development') {
  const isDefaultSecret = JWT_SECRET === 'your-secret-key-change-in-production';
  if (isDefaultSecret) {
    console.warn('⚠️ [JWT] JWT_SECRET이 기본값을 사용 중입니다. .env.local에 JWT_SECRET을 설정하세요.');
  } else {
    console.log('✅ [JWT] JWT_SECRET이 환경 변수에서 로드되었습니다.');
  }
}

export async function generateAccessToken(payload: AuthTokenPayload): Promise<string> {
  if (process.env.NODE_ENV === 'development') {
    console.log('[JWT] Access Token 생성 중...');
  }
  
  const secretKey = getSecretKey(JWT_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = parseExpiresIn(JWT_EXPIRES_IN);
  
  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresIn)
    .sign(secretKey);
  
  return token;
}

export async function generateRefreshToken(payload: AuthTokenPayload): Promise<string> {
  const secretKey = getSecretKey(JWT_REFRESH_SECRET);
  const now = Math.floor(Date.now() / 1000);
  const expiresIn = parseExpiresIn(JWT_REFRESH_EXPIRES_IN);
  
  const token = await new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setExpirationTime(now + expiresIn)
    .sign(secretKey);
  
  return token;
}

export async function verifyAccessToken(token: string): Promise<AuthTokenPayload> {
  try {
    const secretKey = getSecretKey(JWT_SECRET);
    const { payload: decoded } = await jwtVerify(token, secretKey);
    
    // JWTPayload를 AuthTokenPayload로 변환
    const authPayload: AuthTokenPayload = {
      userId: decoded.userId as string,
      email: decoded.email as string,
      role: decoded.role as AuthTokenPayload['role'],
    };
    
    if (process.env.NODE_ENV === 'development') {
      console.log('[JWT] 토큰 검증 성공:', authPayload.email);
    }
    
    return authPayload;
  } catch (error) {
    // 실제 에러 메시지 출력
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (process.env.NODE_ENV === 'development') {
      console.error('[JWT] 토큰 검증 실패:', errorMessage);
      console.error('[JWT] 사용 중인 JWT_SECRET:', JWT_SECRET.substring(0, 10) + '...');
    }
    throw new Error(`Invalid or expired token: ${errorMessage}`);
  }
}

export async function verifyRefreshToken(token: string): Promise<AuthTokenPayload> {
  try {
    const secretKey = getSecretKey(JWT_REFRESH_SECRET);
    const { payload: decoded } = await jwtVerify(token, secretKey);
    
    // JWTPayload를 AuthTokenPayload로 변환
    const authPayload: AuthTokenPayload = {
      userId: decoded.userId as string,
      email: decoded.email as string,
      role: decoded.role as AuthTokenPayload['role'],
    };
    
    return authPayload;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid or expired refresh token: ${errorMessage}`);
  }
}

// expiresIn 문자열을 초 단위로 변환 (예: '10m' -> 600, '7d' -> 604800)
function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) {
    throw new Error(`Invalid expiresIn format: ${expiresIn}`);
  }
  
  const value = parseInt(match[1], 10);
  const unit = match[2];
  
  switch (unit) {
    case 's':
      return value;
    case 'm':
      return value * 60;
    case 'h':
      return value * 60 * 60;
    case 'd':
      return value * 24 * 60 * 60;
    default:
      throw new Error(`Unknown time unit: ${unit}`);
  }
}

