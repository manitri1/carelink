'use client';

import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/store/auth-store';
import type { LocationLog } from '@/lib/location/types';

async function fetchLatestLocation(
  patientId: string,
  token: string,
  refreshAuth: () => Promise<void>
): Promise<LocationLog | null> {
  const response = await fetch(`/api/location/patient/${patientId}?latest=true`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Cache-Control': 'no-cache',
    },
    cache: 'no-store',
  });

  // 401 오류인 경우 토큰 갱신 시도
  if (response.status === 401) {
    console.log('[use-location] 401 오류 감지, 토큰 갱신 시도');
    try {
      await refreshAuth();
      // 토큰 갱신 후 재시도
      const retryResponse = await fetch(`/api/location/patient/${patientId}?latest=true`, {
        headers: {
          Authorization: `Bearer ${useAuthStore.getState().token}`,
          'Cache-Control': 'no-cache',
        },
        cache: 'no-store',
      });
      
      if (!retryResponse.ok) {
        if (retryResponse.status !== 404) {
          throw new Error(`Failed to fetch location after refresh: ${retryResponse.status}`);
        }
        return null;
      }
      
      const retryData = await retryResponse.json();
      return retryData.location || null;
    } catch (refreshError) {
      console.error('[use-location] 토큰 갱신 실패:', refreshError);
      throw new Error('토큰 갱신에 실패했습니다. 다시 로그인해주세요.');
    }
  }

  if (!response.ok) {
    // 404가 아닌 경우에만 에러 처리
    if (response.status !== 404) {
      throw new Error(`Failed to fetch location: ${response.status}`);
    }
    // 404인 경우 null 반환 (위치 데이터 없음)
    return null;
  }

  const data = await response.json();
  // location이 null일 수 있음
  return data.location || null;
}

async function fetchLocationHistory(
  patientId: string,
  token: string,
  limit: number = 10,
  refreshAuth: () => Promise<void>
): Promise<LocationLog[]> {
  const response = await fetch(
    `/api/location/patient/${patientId}?limit=${limit}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Cache-Control': 'no-cache',
      },
      cache: 'no-store',
    }
  );

  // 401 오류인 경우 토큰 갱신 시도
  if (response.status === 401) {
    console.log('[use-location] 401 오류 감지, 토큰 갱신 시도');
    try {
      await refreshAuth();
      // 토큰 갱신 후 재시도
      const retryResponse = await fetch(
        `/api/location/patient/${patientId}?limit=${limit}`,
        {
          headers: {
            Authorization: `Bearer ${useAuthStore.getState().token}`,
            'Cache-Control': 'no-cache',
          },
          cache: 'no-store',
        }
      );
      
      if (!retryResponse.ok) {
        throw new Error(`Failed to fetch location history after refresh: ${retryResponse.status}`);
      }
      
      const retryData = await retryResponse.json();
      return retryData.locations || [];
    } catch (refreshError) {
      console.error('[use-location] 토큰 갱신 실패:', refreshError);
      throw new Error('토큰 갱신에 실패했습니다. 다시 로그인해주세요.');
    }
  }

  if (!response.ok) {
    throw new Error(`Failed to fetch location history: ${response.status}`);
  }

  const data = await response.json();
  return data.locations || [];
}

export function useLatestLocation(patientId: string | null) {
  const { token, refreshAuth } = useAuthStore();

  return useQuery({
    queryKey: ['location', 'latest', patientId],
    queryFn: () => {
      if (!patientId || !token) {
        throw new Error('Patient ID and token are required');
      }
      return fetchLatestLocation(patientId, token, refreshAuth);
    },
    enabled: !!patientId && !!token,
    refetchInterval: 5000, // 5초마다 갱신
    refetchIntervalInBackground: true, // 백그라운드에서도 갱신
    staleTime: 0, // 데이터를 즉시 stale로 표시하여 항상 최신 데이터 가져오기
    retry: (failureCount, error) => {
      // 401 오류는 토큰 갱신 후 재시도하므로 별도로 처리
      if (error instanceof Error && error.message.includes('토큰 갱신')) {
        return false; // 토큰 갱신 실패 시 재시도하지 않음
      }
      return failureCount < 2; // 최대 2번 재시도
    },
  });
}

export function useLocationHistory(patientId: string | null, limit: number = 10) {
  const { token, refreshAuth } = useAuthStore();

  return useQuery({
    queryKey: ['location', 'history', patientId, limit],
    queryFn: () => {
      if (!patientId || !token) {
        throw new Error('Patient ID and token are required');
      }
      return fetchLocationHistory(patientId, token, limit, refreshAuth);
    },
    enabled: !!patientId && !!token,
    refetchInterval: 10000, // 10초마다 갱신 (더 자주 업데이트)
    refetchIntervalInBackground: true, // 백그라운드에서도 갱신
    staleTime: 0, // 데이터를 즉시 stale로 표시하여 항상 최신 데이터 가져오기
    cacheTime: 0, // 캐시를 즉시 삭제하여 항상 최신 데이터 사용
    retry: (failureCount, error) => {
      // 401 오류는 토큰 갱신 후 재시도하므로 별도로 처리
      if (error instanceof Error && error.message.includes('토큰 갱신')) {
        return false; // 토큰 갱신 실패 시 재시도하지 않음
      }
      return failureCount < 2; // 최대 2번 재시도
    },
  });
}

