/**
 * 활동 로그 API 클라이언트
 */
import type { ActivityLog, CreateActivityLogRequest } from './types';

/**
 * 활동 로그 목록 조회
 */
export async function fetchActivityLogs(
  patientId: string,
  limit: number = 100
): Promise<ActivityLog[]> {
  const response = await fetch(
    `/api/activity-logs?patientId=${patientId}&limit=${limit}`
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '활동 로그 조회 실패');
  }

  const data = await response.json();
  return data.logs || [];
}

/**
 * 활동 로그 생성
 */
export async function createActivityLog(
  request: CreateActivityLogRequest
): Promise<ActivityLog> {
  const response = await fetch('/api/activity-logs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || '활동 로그 생성 실패');
  }

  const data = await response.json();
  return data.log;
}

