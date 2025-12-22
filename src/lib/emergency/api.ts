/**
 * Emergency 서비스 API 클라이언트
 */
export interface EmergencyReport {
  id: string;
  patientId: string;
  userId: string;
  status: 'pending' | 'submitted' | 'in_progress' | 'completed' | 'cancelled';
  triggerType: 'manual' | 'geofence_exit' | 'ai_high_risk';
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  riskScore?: number;
  description?: string;
  controlCenterReportId?: string;
  submittedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmergencyReportRequest {
  patientId: string;
  userId: string;
  triggerType: 'manual' | 'geofence_exit' | 'ai_high_risk';
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  riskScore?: number;
  description?: string;
}

const EMERGENCY_SERVICE_URL =
  process.env.NEXT_PUBLIC_EMERGENCY_SERVICE_URL || 'http://localhost:3003';

/**
 * 긴급 신고 목록 조회
 */
export async function fetchEmergencyReports(
  patientId?: string,
  status?: string,
  limit: number = 100
): Promise<EmergencyReport[]> {
  try {
    const params = new URLSearchParams();
    if (patientId) params.append('patientId', patientId);
    if (status) params.append('status', status);
    params.append('limit', limit.toString());

    const response = await fetch(
      `${EMERGENCY_SERVICE_URL}/api/v1/reports?${params.toString()}`
    );

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || '긴급 신고 목록 조회 실패');
    }

    const data = await response.json();
    return data.reports || [];
  } catch (error) {
    // 네트워크 에러 또는 서비스 미실행 시 처리
    if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
      console.warn('[Emergency Service] 서비스에 연결할 수 없습니다. 긴급 신고 서비스가 실행 중인지 확인하세요:', EMERGENCY_SERVICE_URL);
      // 서비스가 실행되지 않을 때는 빈 배열 반환 (에러를 던지지 않음)
      return [];
    }
    throw error;
  }
}

/**
 * 긴급 신고 상세 조회
 */
export async function fetchEmergencyReportById(
  id: string
): Promise<EmergencyReport> {
  const response = await fetch(
    `${EMERGENCY_SERVICE_URL}/api/v1/reports/${id}`
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '긴급 신고 조회 실패');
  }

  const data = await response.json();
  return data.report;
}

