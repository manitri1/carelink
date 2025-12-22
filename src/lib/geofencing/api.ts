/**
 * Geo-fencing 서비스 API 클라이언트
 */
import type { GeoJSON } from 'geojson';

export interface GeoFence {
  id: string;
  patientId: string;
  userId: string;
  name: string;
  type: 'circle' | 'polygon';
  geometry: GeoJSON.Geometry;
  isActive: boolean;
  bufferDistance?: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateGeoFenceRequest {
  patientId: string;
  userId: string;
  name: string;
  type: 'circle' | 'polygon';
  geometry: GeoJSON.Geometry;
  isActive?: boolean;
  bufferDistance?: number;
}

export interface UpdateGeoFenceRequest {
  name?: string;
  type?: 'circle' | 'polygon';
  geometry?: GeoJSON.Geometry;
  isActive?: boolean;
  bufferDistance?: number;
}

const GEO_FENCING_SERVICE_URL =
  process.env.NEXT_PUBLIC_GEO_FENCING_SERVICE_URL || 'http://localhost:3002';

/**
 * Geo-fence 목록 조회
 */
export async function fetchGeoFences(patientId: string): Promise<GeoFence[]> {
  const response = await fetch(
    `${GEO_FENCING_SERVICE_URL}/api/v1/geofences?patientId=${patientId}`
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Geo-fence 목록 조회 실패');
  }

  const data = await response.json();
  return data.geoFences || [];
}

/**
 * Geo-fence 생성
 */
export async function createGeoFence(
  request: CreateGeoFenceRequest
): Promise<GeoFence> {
  const response = await fetch(`${GEO_FENCING_SERVICE_URL}/api/v1/geofences`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Geo-fence 생성 실패');
  }

  const data = await response.json();
  return data.geoFence;
}

/**
 * Geo-fence 수정
 */
export async function updateGeoFence(
  id: string,
  request: UpdateGeoFenceRequest
): Promise<GeoFence> {
  const response = await fetch(
    `${GEO_FENCING_SERVICE_URL}/api/v1/geofences/${id}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Geo-fence 수정 실패');
  }

  const data = await response.json();
  return data.geoFence;
}

/**
 * Geo-fence 삭제
 */
export async function deleteGeoFence(id: string): Promise<void> {
  const response = await fetch(
    `${GEO_FENCING_SERVICE_URL}/api/v1/geofences/${id}`,
    {
      method: 'DELETE',
    }
  );

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || 'Geo-fence 삭제 실패');
  }
}

