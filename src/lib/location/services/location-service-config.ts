import type { LocationServiceProvider } from './location-service.interface';

/**
 * 위치 서비스 설정
 */
export interface LocationServiceConfig {
  /**
   * 기본 위치 서비스 제공자
   */
  defaultProvider: LocationServiceProvider;

  /**
   * Traccar 설정
   */
  traccar?: {
    apiUrl?: string;
    apiKey?: string;
    webhookSecret?: string;
  };

  /**
   * Smart Tag 설정
   */
  smarttag?: {
    webhookSecret?: string;
  };
}

/**
 * 환경 변수에서 위치 서비스 설정 로드
 */
export function loadLocationServiceConfig(): LocationServiceConfig {
  const provider = (process.env.LOCATION_SERVICE_PROVIDER || 'simulator') as LocationServiceProvider;

  const config: LocationServiceConfig = {
    defaultProvider: provider,
  };

  // Traccar 설정
  if (process.env.TRACCAR_API_URL || process.env.TRACCAR_API_KEY || process.env.TRACCAR_WEBHOOK_SECRET) {
    config.traccar = {
      apiUrl: process.env.TRACCAR_API_URL,
      apiKey: process.env.TRACCAR_API_KEY,
      webhookSecret: process.env.TRACCAR_WEBHOOK_SECRET,
    };
  }

  // Smart Tag 설정
  if (process.env.SMARTTHINGS_WEBHOOK_SECRET) {
    config.smarttag = {
      webhookSecret: process.env.SMARTTHINGS_WEBHOOK_SECRET,
    };
  }

  return config;
}

/**
 * 위치 서비스 설정 싱글톤
 */
let configInstance: LocationServiceConfig | null = null;

/**
 * 위치 서비스 설정 가져오기
 */
export function getLocationServiceConfig(): LocationServiceConfig {
  if (!configInstance) {
    configInstance = loadLocationServiceConfig();
  }
  return configInstance;
}

/**
 * 기본 위치 서비스 제공자 가져오기
 */
export function getDefaultLocationServiceProvider(): LocationServiceProvider {
  const config = getLocationServiceConfig();
  return config.defaultProvider;
}

/**
 * Traccar 설정 가져오기
 */
export function getTraccarConfig() {
  const config = getLocationServiceConfig();
  return config.traccar || {};
}

/**
 * Smart Tag 설정 가져오기
 */
export function getSmartTagConfig() {
  const config = getLocationServiceConfig();
  return config.smarttag || {};
}

