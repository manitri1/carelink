/**
 * Geo-fencing 서비스 경보 API 클라이언트
 */
export interface GeofenceAlert {
  id: string;
  patientId: string;
  geoFenceId: string;
  alertType: 'exit' | 'enter';
  latitude: number;
  longitude: number;
  distance: number;
  timestamp: string;
  notificationSent: boolean;
  notificationChannels?: string[];
}

const GEO_FENCING_SERVICE_URL =
  process.env.NEXT_PUBLIC_GEO_FENCING_SERVICE_URL || 'http://localhost:3002';

/**
 * 경보 로그 조회
 */
export async function fetchGeofenceAlerts(
  patientId?: string,
  geoFenceId?: string,
  limit: number = 100
): Promise<GeofenceAlert[]> {
  try {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (geoFenceId) params.append('geoFenceId', geoFenceId);
    params.append('limit', limit.toString());

    const response = await fetch(
      `${GEO_FENCING_SERVICE_URL}/api/v1/alerts?${params.toString()}`
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || '경보 로그 조회 실패');
    }

    const data = await response.json();
    return data.alerts || [];
  } catch (error) {
    // 네트워크 에러 또는 서비스 미실행 시 처리
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      // 개발 환경에서만 경고 로그 출력 (프로덕션에서는 조용히 처리)
      if (process.env.NODE_ENV === 'development') {
        console.warn('[Geo-fencing Service] 서비스에 연결할 수 없습니다. Geo-fencing 서비스가 실행 중인지 확인하세요:', GEO_FENCING_SERVICE_URL);
      }
      // 서비스가 실행되지 않을 때는 빈 배열 반환 (에러를 던지지 않음)
      return [];
    }
    throw error;
  }
}

