'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useAuthStore } from '@/store/auth-store';
import type { LocationLog } from '@/lib/location/types';

interface UseLocationStreamOptions {
  enabled?: boolean;
  maxLocations?: number;
}

interface UseLocationStreamReturn {
  locations: LocationLog[];
  isConnected: boolean;
  error: Error | null;
  latestLocation: LocationLog | null;
  reconnect: () => void;
}

/**
 * 실시간 위치 데이터 스트림 훅
 * SSE를 통해 실시간 위치 데이터를 수신
 * 
 * @param patientId - 환자 ID
 * @param options - 옵션 (enabled: 활성화 여부, maxLocations: 최대 위치 개수)
 * @returns 위치 데이터 및 연결 상태
 */
export function useLocationStream(
  patientId: string | null,
  options: UseLocationStreamOptions = {}
): UseLocationStreamReturn {
  const { enabled = true, maxLocations = 100 } = options;
  const { token } = useAuthStore();
  const [locations, setLocations] = useState<LocationLog[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;
  const reconnectDelay = 3000; // 3초

  const cleanup = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    setIsConnected(false);
  }, []);

  const connect = useCallback(() => {
    if (!enabled || !patientId || !token) {
      return;
    }

    // 기존 연결 종료
    cleanup();

    // SSE 연결 생성 (쿼리 파라미터로 토큰 전달)
    const url = `/api/location/stream/${patientId}?token=${encodeURIComponent(token)}`;
    const eventSource = new EventSource(url);

    eventSource.onopen = () => {
      console.log('[useLocationStream] SSE 연결 성공');
      setIsConnected(true);
      setError(null);
      reconnectAttemptsRef.current = 0; // 재연결 시도 횟수 리셋
    };

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        
        // 연결 확인 메시지
        if (data.type === 'connected') {
          console.log('[useLocationStream] 연결 확인:', data);
          return;
        }

        // Heartbeat 메시지
        if (data.type === 'heartbeat') {
          console.log('[useLocationStream] Heartbeat 수신:', data.timestamp);
          return;
        }

        // 위치 데이터 추가
        const location = data as LocationLog;
        setLocations(prev => {
          // 중복 제거 (같은 ID가 있으면 업데이트)
          const existingIndex = prev.findIndex(l => l.id === location.id);
          if (existingIndex >= 0) {
            const updated = [...prev];
            updated[existingIndex] = location;
            return updated;
          }
          
          // 새 위치를 맨 앞에 추가하고 최대 개수 제한
          const updated = [location, ...prev];
          return updated.slice(0, maxLocations);
        });
      } catch (err) {
        console.error('[useLocationStream] 데이터 파싱 오류:', err);
        setError(err instanceof Error ? err : new Error('Failed to parse location data'));
      }
    };

    eventSource.onerror = (err) => {
      console.error('[useLocationStream] SSE 오류:', err);
      setIsConnected(false);
      
      // EventSource가 자동으로 재연결을 시도하지만, 실패 시 수동 재연결
      if (eventSource.readyState === EventSource.CLOSED) {
        setError(new Error('SSE connection closed'));
        
        // 재연결 시도
        if (reconnectAttemptsRef.current < maxReconnectAttempts) {
          reconnectAttemptsRef.current += 1;
          console.log(`[useLocationStream] 재연결 시도 ${reconnectAttemptsRef.current}/${maxReconnectAttempts}`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, reconnectDelay);
        } else {
          console.error('[useLocationStream] 최대 재연결 시도 횟수 초과');
          setError(new Error('Failed to reconnect after multiple attempts'));
        }
      }
    };

    eventSourceRef.current = eventSource;
  }, [enabled, patientId, token, maxLocations, cleanup]);

  // 수동 재연결 함수
  const reconnect = useCallback(() => {
    reconnectAttemptsRef.current = 0;
    connect();
  }, [connect]);

  useEffect(() => {
    connect();

    // 정리 함수
    return () => {
      cleanup();
    };
  }, [connect, cleanup]);

  return {
    locations,
    isConnected,
    error,
    latestLocation: locations[0] || null,
    reconnect,
  };
}

