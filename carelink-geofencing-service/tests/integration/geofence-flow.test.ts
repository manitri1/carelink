/**
 * E2E 테스트: Geo-fence 전체 플로우
 * 
 * 이 테스트는 실제 API를 호출하여 전체 플로우를 테스트합니다.
 * 서버가 실행 중이어야 합니다: npm run dev
 * 
 * 실행 방법:
 * 1. 서버 실행: npm run dev (별도 터미널)
 * 2. 테스트 실행: npm test -- integration
 */

// Node.js 환경에서 fetch 사용
import fetch from 'node-fetch';
import circleGeofences from '../data/circle_geofences.json';
import locationDataInside from '../data/location_data_inside.json';
import locationDataOutside from '../data/location_data_outside.json';

const API_BASE_URL = process.env.API_BASE_URL || 'http://localhost:3001';

describe('Geo-fence E2E Flow', () => {
  let createdGeofenceId: string;

  it('should create geofence, check exit, and verify results', async () => {
    // 1. Geo-fence 생성
    const createResponse = await fetch(`${API_BASE_URL}/api/v1/geofences`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: circleGeofences[0].patientId,
        userId: circleGeofences[0].userId,
        name: circleGeofences[0].name,
        type: circleGeofences[0].type,
        geometry: circleGeofences[0].geometry,
        isActive: circleGeofences[0].isActive,
        bufferDistance: circleGeofences[0].bufferDistance,
      }),
    });

    expect(createResponse.ok).toBe(true);
    const createData = await createResponse.json();
    expect(createData.success).toBe(true);
    expect(createData.geoFence).toBeDefined();
    createdGeofenceId = createData.geoFence.id;

    // 2. 이탈 체크 (내부 위치)
    const insideLocation = locationDataInside[0];
    const checkInsideResponse = await fetch(`${API_BASE_URL}/api/v1/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: insideLocation.patientId,
        latitude: insideLocation.latitude,
        longitude: insideLocation.longitude,
        accuracy: insideLocation.accuracy,
      }),
    });

    expect(checkInsideResponse.ok).toBe(true);
    const checkInsideData = await checkInsideResponse.json();
    expect(checkInsideData.success).toBe(true);
    expect(checkInsideData.exited).toBe(insideLocation.expectedExited);

    // 3. 이탈 체크 (외부 위치)
    const outsideLocation = locationDataOutside[0];
    const checkOutsideResponse = await fetch(`${API_BASE_URL}/api/v1/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: outsideLocation.patientId,
        latitude: outsideLocation.latitude,
        longitude: outsideLocation.longitude,
        accuracy: outsideLocation.accuracy,
      }),
    });

    expect(checkOutsideResponse.ok).toBe(true);
    const checkOutsideData = await checkOutsideResponse.json();
    expect(checkOutsideData.success).toBe(true);
    expect(checkOutsideData.exited).toBe(outsideLocation.expectedExited);

    // 4. 경보 로그 확인
    const alertsResponse = await fetch(
      `${API_BASE_URL}/api/v1/alerts?patientId=${insideLocation.patientId}`
    );
    
    if (alertsResponse.ok) {
      const alertsData = await alertsResponse.json();
      expect(alertsData.success).toBe(true);
      expect(Array.isArray(alertsData.alerts)).toBe(true);
    }
  }, 30000); // 30초 타임아웃

  afterAll(async () => {
    // 정리: 생성한 Geo-fence 삭제 (선택사항)
    if (createdGeofenceId) {
      try {
        await fetch(`${API_BASE_URL}/api/v1/geofences/${createdGeofenceId}`, {
          method: 'DELETE',
        });
      } catch (error) {
        // 무시
      }
    }
  });
});

