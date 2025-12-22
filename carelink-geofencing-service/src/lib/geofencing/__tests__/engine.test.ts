// Turf.js 모킹
jest.mock('@turf/turf', () => ({
  distance: jest.fn((point1, point2, options) => {
    // 간단한 거리 계산 (Haversine 근사)
    const [lon1, lat1] = point1.geometry.coordinates;
    const [lon2, lat2] = point2.geometry.coordinates;
    const R = 6371000; // 지구 반경 (미터)
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }),
  point: jest.fn((coords) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: coords },
  })),
  polygon: jest.fn((coords) => ({
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: coords },
  })),
  booleanPointInPolygon: jest.fn((point, polygon) => {
    // 간단한 Point-in-Polygon 체크 (사각형만)
    const [lon, lat] = point.geometry.coordinates;
    const ring = polygon.geometry.coordinates[0];
    const [minLon, maxLon] = [Math.min(...ring.map((c: number[]) => c[0])), Math.max(...ring.map((c: number[]) => c[0]))];
    const [minLat, maxLat] = [Math.min(...ring.map((c: number[]) => c[1])), Math.max(...ring.map((c: number[]) => c[1]))];
    return lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat;
  }),
  pointToLineDistance: jest.fn(() => 10), // 기본값 10m
  lineString: jest.fn((coords) => ({
    type: 'Feature',
    geometry: { type: 'LineString', coordinates: coords },
  })),
}));

import { checkGeofenceExit, findExitedGeofences } from '../engine';
import type { CircleGeoFence, PolygonGeoFence } from '@/lib/types/geofence';

describe('Geo-fencing Engine', () => {
  describe('checkGeofenceExit - Circle', () => {
    it('should detect exit when point is outside circle', async () => {
      const geoFence: CircleGeoFence = {
        id: '1',
        patientId: 'patient-1',
        userId: 'user-1',
        name: 'Test Circle',
        type: 'circle',
        geometry: {
          type: 'Point',
          coordinates: [126.978, 37.5665],
        },
        isActive: true,
        radius: 100, // 100미터 반경
        bufferDistance: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 경계 밖의 위치 (150미터 떨어진 곳)
      const result = await checkGeofenceExit(
        geoFence,
        37.5675, // 약 150미터 떨어진 위치
        126.9780,
        10.0
      );

      expect(result.exited).toBe(true);
      expect(result.distance).toBeGreaterThan(0);
    });

    it('should not detect exit when point is inside circle', async () => {
      const geoFence: CircleGeoFence = {
        id: '1',
        patientId: 'patient-1',
        userId: 'user-1',
        name: 'Test Circle',
        type: 'circle',
        geometry: {
          type: 'Point',
          coordinates: [126.978, 37.5665],
        },
        isActive: true,
        radius: 100,
        bufferDistance: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 경계 안의 위치
      const result = await checkGeofenceExit(
        geoFence,
        37.5666, // 약 50미터 떨어진 위치
        126.9780,
        10.0
      );

      expect(result.exited).toBe(false);
    });

    it('should consider buffer distance and accuracy', async () => {
      const geoFence: CircleGeoFence = {
        id: '1',
        patientId: 'patient-1',
        userId: 'user-1',
        name: 'Test Circle',
        type: 'circle',
        geometry: {
          type: 'Point',
          coordinates: [126.978, 37.5665],
        },
        isActive: true,
        radius: 100,
        bufferDistance: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 경계 근처 위치 (버퍼 거리 + 정확도 고려)
      const result = await checkGeofenceExit(
        geoFence,
        37.5674, // 약 90미터 떨어진 위치
        126.9780,
        10.0
      );

      // 반경(100) + 버퍼(10) + 정확도(10) = 120m 이내면 이탈하지 않음
      expect(result.exited).toBe(false);
    });
  });

  describe('checkGeofenceExit - Polygon', () => {
    it('should detect exit when point is outside polygon', async () => {
      const geoFence: PolygonGeoFence = {
        id: '1',
        patientId: 'patient-1',
        userId: 'user-1',
        name: 'Test Polygon',
        type: 'polygon',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [126.977, 37.5655],
            [126.979, 37.5655],
            [126.979, 37.5675],
            [126.977, 37.5675],
            [126.977, 37.5655],
          ]],
        },
        isActive: true,
        bufferDistance: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 경계 밖의 위치
      const result = await checkGeofenceExit(
        geoFence,
        37.5680, // 다각형 밖
        126.9785,
        10.0
      );

      expect(result.exited).toBe(true);
    });

    it('should not detect exit when point is inside polygon', async () => {
      const geoFence: PolygonGeoFence = {
        id: '1',
        patientId: 'patient-1',
        userId: 'user-1',
        name: 'Test Polygon',
        type: 'polygon',
        geometry: {
          type: 'Polygon',
          coordinates: [[
            [126.977, 37.5655],
            [126.979, 37.5655],
            [126.979, 37.5675],
            [126.977, 37.5675],
            [126.977, 37.5655],
          ]],
        },
        isActive: true,
        bufferDistance: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 다각형 내부 위치
      const result = await checkGeofenceExit(
        geoFence,
        37.5665, // 다각형 중심
        126.9780,
        10.0
      );

      expect(result.exited).toBe(false);
    });
  });

  describe('findExitedGeofences', () => {
    it('should find all exited geofences', async () => {
      const geoFences: CircleGeoFence[] = [
        {
          id: '1',
          patientId: 'patient-1',
          userId: 'user-1',
          name: 'Circle 1',
          type: 'circle',
          geometry: {
            type: 'Point',
            coordinates: [126.978, 37.5665],
          },
          isActive: true,
          radius: 100,
          bufferDistance: 10,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        {
          id: '2',
          patientId: 'patient-1',
          userId: 'user-1',
          name: 'Circle 2',
          type: 'circle',
          geometry: {
            type: 'Point',
            coordinates: [126.9826, 37.5636],
          },
          isActive: true,
          radius: 500,
          bufferDistance: 20,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      // 첫 번째 Circle 밖, 두 번째 Circle 안
      const exited = await findExitedGeofences(
        geoFences,
        37.5675, // 첫 번째 Circle 밖
        126.9780,
        10.0
      );

      expect(exited.length).toBe(1);
      expect(exited[0].geoFence.id).toBe('1');
    });

    it('should ignore inactive geofences', async () => {
      const geoFences: CircleGeoFence[] = [
        {
          id: '1',
          patientId: 'patient-1',
          userId: 'user-1',
          name: 'Inactive Circle',
          type: 'circle',
          geometry: {
            type: 'Point',
            coordinates: [126.978, 37.5665],
          },
          isActive: false, // 비활성화
          radius: 100,
          bufferDistance: 10,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const exited = await findExitedGeofences(
        geoFences,
        37.5675, // Circle 밖
        126.9780,
        10.0
      );

      expect(exited.length).toBe(0);
    });
  });
});

