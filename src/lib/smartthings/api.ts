/**
 * SmartThings Find API 클라이언트
 */

import { smartThingsConfig } from './config';
import { refreshAccessToken, isTokenExpired } from './auth';
import { getSmartThingsToken, updateSmartThingsToken } from './db';
import type { SmartThingsToken, SmartThingsDevice, SmartThingsDeviceStatus, SmartThingsApiError } from './types';

/**
 * API 요청 헤더 생성
 */
async function getAuthHeaders(userId: string): Promise<HeadersInit> {
  let token = await getSmartThingsToken(userId);
  
  if (!token) {
    throw new Error('SmartThings token not found. Please authenticate first.');
  }
  
  // 토큰 만료 확인 및 갱신
  if (isTokenExpired(token)) {
    console.log('[SmartThings API] Token expired, refreshing...');
    try {
      token = await refreshAccessToken(token.refreshToken);
      await updateSmartThingsToken(userId, token);
      console.log('[SmartThings API] Token refreshed successfully');
    } catch (error) {
      console.error('[SmartThings API] Token refresh failed:', error);
      throw new Error('Failed to refresh SmartThings token. Please re-authenticate.');
    }
  }
  
  return {
    'Authorization': `Bearer ${token.accessToken}`,
    'Content-Type': 'application/json',
  };
}

/**
 * API 요청 실행 (재시도 로직 포함)
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxAttempts: number = smartThingsConfig.retry.maxAttempts
): Promise<Response> {
  let lastError: Error | null = null;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(url, options);
      
      // Rate limiting 처리
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        const waitTime = retryAfter ? parseInt(retryAfter, 10) * 1000 : 
          smartThingsConfig.retry.backoffMs * Math.pow(2, attempt - 1);
        
        console.warn(
          `[SmartThings API] Rate limit exceeded. Waiting ${waitTime}ms before retry ${attempt}/${maxAttempts}`
        );
        
        if (attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, waitTime));
          continue;
        }
      }
      
      return response;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      console.error(`[SmartThings API] Request failed (attempt ${attempt}/${maxAttempts}):`, lastError);
      
      if (attempt < maxAttempts) {
        const backoffMs = smartThingsConfig.retry.backoffMs * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, backoffMs));
      }
    }
  }
  
  throw lastError || new Error('API request failed after all retries');
}

/**
 * 기기 목록 조회
 */
export async function getDevices(userId: string): Promise<SmartThingsDevice[]> {
  const headers = await getAuthHeaders(userId);
  const url = `${smartThingsConfig.api.baseUrl}${smartThingsConfig.api.devicesEndpoint}`;
  
  const response = await fetchWithRetry(url, {
    method: 'GET',
    headers,
  });
  
  if (!response.ok) {
    const error: SmartThingsApiError = await response.json().catch(() => ({
      error: 'Unknown error',
    }));
    throw new Error(
      `Failed to fetch devices: ${response.status} ${response.statusText}. ` +
      `Error: ${error.error}`
    );
  }
  
  const data = await response.json();
  
  // SmartThings API 응답 형식에 맞게 변환
  return (data.items || []).map((item: any) => ({
    deviceId: item.deviceId,
    name: item.name || item.label || 'Unknown Device',
    label: item.label,
    deviceType: item.type?.startsWith('BLE') ? 'BLE' : 'GPS',
    manufacturerName: item.manufacturerName,
    modelName: item.modelName,
    locationId: item.locationId,
    roomId: item.roomId,
  }));
}

/**
 * 기기 위치 조회
 */
export async function getDeviceLocation(
  userId: string,
  deviceId: string
): Promise<SmartThingsDeviceStatus | null> {
  const headers = await getAuthHeaders(userId);
  
  // SmartThings Find API 엔드포인트 (실제 API 문서 참조 필요)
  // 예시 URL (실제 API 스펙에 맞게 수정 필요)
  const url = `${smartThingsConfig.api.baseUrl}${smartThingsConfig.api.devicesEndpoint}/${deviceId}/location`;
  
  try {
    const response = await fetchWithRetry(url, {
      method: 'GET',
      headers,
    });
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      const error: SmartThingsApiError = await response.json().catch(() => ({
        error: 'Unknown error',
      }));
      throw new Error(
        `Failed to fetch device location: ${response.status} ${response.statusText}. ` +
        `Error: ${error.error}`
      );
    }
    
    const data = await response.json();
    
    // 디버깅: API 응답 로그
    if (process.env.NODE_ENV === 'development') {
      console.log('[SmartThings API] Device location response:', JSON.stringify(data, null, 2));
      if (data.location) {
        console.log('[SmartThings API] Location data:', {
          latitude: data.location.latitude,
          longitude: data.location.longitude,
          lat: data.location.lat,
          lng: data.location.lng,
          coordinates: data.location.coordinates,
        });
      }
    }
    
    // SmartThings API 응답 형식 확인 및 처리
    // API가 다양한 형식으로 응답할 수 있으므로 여러 형식 지원
    let location: SmartThingsLocation | undefined;
    if (data.location) {
      // 형식 1: { latitude, longitude }
      if (data.location.latitude !== undefined && data.location.longitude !== undefined) {
        location = {
          latitude: data.location.latitude,
          longitude: data.location.longitude,
          accuracy: data.location.accuracy,
          altitude: data.location.altitude,
          timestamp: new Date(data.location.timestamp || Date.now()),
          source: data.location.source,
        };
      }
      // 형식 2: { lat, lng }
      else if (data.location.lat !== undefined && data.location.lng !== undefined) {
        location = {
          latitude: data.location.lat,
          longitude: data.location.lng,
          accuracy: data.location.accuracy,
          altitude: data.location.altitude,
          timestamp: new Date(data.location.timestamp || Date.now()),
          source: data.location.source,
        };
      }
      // 형식 3: [longitude, latitude] 배열 (GeoJSON 형식)
      else if (Array.isArray(data.location.coordinates) && data.location.coordinates.length >= 2) {
        // GeoJSON은 [longitude, latitude] 순서이므로 반대로 변환
        location = {
          latitude: data.location.coordinates[1],
          longitude: data.location.coordinates[0],
          accuracy: data.location.accuracy,
          altitude: data.location.altitude,
          timestamp: new Date(data.location.timestamp || Date.now()),
          source: data.location.source,
        };
      }
    }
    
    return {
      deviceId,
      location,
      batteryLevel: data.batteryLevel,
      signalStrength: data.signalStrength,
      isOnline: data.isOnline !== false,
      lastSeen: new Date(data.lastSeen || Date.now()),
    };
  } catch (error) {
    console.error(`[SmartThings API] Error fetching device location for ${deviceId}:`, error);
    throw error;
  }
}

/**
 * 기기 상태 조회 (위치 포함)
 */
export async function getDeviceStatus(
  userId: string,
  deviceId: string
): Promise<SmartThingsDeviceStatus | null> {
  return getDeviceLocation(userId, deviceId);
}

