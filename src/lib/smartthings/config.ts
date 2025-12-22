/**
 * SmartThings API 설정
 */

export const smartThingsConfig = {
  // OAuth 설정
  oauth: {
    authorizationUrl: 'https://account.smartthings.com/oauth/authorize',
    tokenUrl: 'https://account.smartthings.com/oauth/token',
    scope: 'r:devices:* r:locations:*',
  },
  
  // API 엔드포인트
  api: {
    baseUrl: 'https://api.smartthings.com/v1',
    devicesEndpoint: '/devices',
    locationsEndpoint: '/locations',
  },
  
  // 폴링 설정
  polling: {
    defaultInterval: 30, // 초 (기본값: 30초)
    minInterval: 5, // 최소 간격: 5초
    maxInterval: 300, // 최대 간격: 5분
  },
  
  // 재시도 설정
  retry: {
    maxAttempts: 3,
    backoffMs: 1000, // 초기 백오프: 1초
  },
} as const;

/**
 * 환경 변수에서 SmartThings 설정 가져오기
 */
export function getSmartThingsConfig() {
  const clientId = process.env.SMARTTHINGS_CLIENT_ID;
  const clientSecret = process.env.SMARTTHINGS_CLIENT_SECRET;
  const redirectUri = process.env.SMARTTHINGS_REDIRECT_URI || 
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/smartthings/callback`;
  
  if (!clientId || !clientSecret) {
    throw new Error(
      'SmartThings API credentials are not configured. ' +
      'Please set SMARTTHINGS_CLIENT_ID and SMARTTHINGS_CLIENT_SECRET environment variables.'
    );
  }
  
  return {
    clientId,
    clientSecret,
    redirectUri,
    authorizationUrl: smartThingsConfig.oauth.authorizationUrl,
    tokenUrl: smartThingsConfig.oauth.tokenUrl,
    scope: smartThingsConfig.oauth.scope,
  };
}

