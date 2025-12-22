/**
 * 테스트 데이터 생성 스크립트
 * 
 * 사용 방법:
 * npx tsx scripts/generate_test_data.ts
 * 또는
 * npm run generate:test-data
 */

import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

interface CircleGeoFence {
  patientId: string;
  userId: string;
  name: string;
  type: 'circle';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  isActive: boolean;
  bufferDistance: number;
  radius?: number; // Circle의 경우 반경 정보 (메타데이터)
}

interface PolygonGeoFence {
  patientId: string;
  userId: string;
  name: string;
  type: 'polygon';
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];
  };
  isActive: boolean;
  bufferDistance: number;
}

interface LocationData {
  patientId: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  expectedExited?: boolean; // 예상 결과 (테스트용)
  description?: string; // 설명
}

function generateCircleGeofence(
  patientId: string,
  userId: string,
  name: string,
  center: [number, number],
  radius: number,
  bufferDistance: number = 10
): CircleGeoFence {
  return {
    patientId,
    userId,
    name,
    type: 'circle',
    geometry: {
      type: 'Point',
      coordinates: center,
    },
    isActive: true,
    bufferDistance,
    radius, // 메타데이터로 저장
  };
}

function generatePolygonGeofence(
  patientId: string,
  userId: string,
  name: string,
  coordinates: number[][][],
  bufferDistance: number = 10
): PolygonGeoFence {
  return {
    patientId,
    userId,
    name,
    type: 'polygon',
    geometry: {
      type: 'Polygon',
      coordinates,
    },
    isActive: true,
    bufferDistance,
  };
}

// 거리 계산 헬퍼 (간단한 Haversine 근사)
function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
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
}

// Circle Geo-fence 생성 (10개)
const circleGeofences: CircleGeoFence[] = [
  // 1. 기본 Circle (반경 100m) - 서울시청
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '집 (Circle)',
    [126.978, 37.5665],
    100,
    10
  ),
  
  // 2. 큰 Circle (반경 500m) - 명동
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '명동 지역 (Circle)',
    [126.9826, 37.5636],
    500,
    20
  ),
  
  // 3. 작은 Circle (반경 50m) - 강남역
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '강남역 (Circle)',
    [127.0276, 37.4980],
    50,
    5
  ),
  
  // 4. 중간 Circle (반경 200m) - 홍대입구역
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '홍대입구역 (Circle)',
    [126.9230, 37.5569],
    200,
    15
  ),
  
  // 5. 작은 Circle (반경 30m) - 이태원
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '이태원 (Circle)',
    [126.9942, 37.5347],
    30,
    5
  ),
  
  // 6. 큰 Circle (반경 1000m) - 잠실
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '잠실 지역 (Circle)',
    [127.1000, 37.5133],
    1000,
    30
  ),
  
  // 7. 중간 Circle (반경 150m) - 종로
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '종로 (Circle)',
    [126.9786, 37.5700],
    150,
    12
  ),
  
  // 8. 작은 Circle (반경 75m) - 신촌
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '신촌 (Circle)',
    [126.9369, 37.5551],
    75,
    8
  ),
  
  // 9. 큰 Circle (반경 300m) - 여의도
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '여의도 (Circle)',
    [126.9244, 37.5219],
    300,
    25
  ),
  
  // 10. 중간 Circle (반경 120m) - 압구정
  generateCircleGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '압구정 (Circle)',
    [127.0286, 37.5275],
    120,
    10
  ),
];

// Polygon Geo-fence 생성 (10개)
const polygonGeofences: PolygonGeoFence[] = [
  // 1. 사각형 Polygon - 서울시청
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '집 (Polygon)',
    [[
      [126.977, 37.5655],
      [126.979, 37.5655],
      [126.979, 37.5675],
      [126.977, 37.5675],
      [126.977, 37.5655],
    ]],
    10
  ),
  
  // 2. 복잡한 5각형 - 홍대입구역
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '홍대 지역 (Polygon)',
    [[
      [126.922, 37.556],
      [126.924, 37.555],
      [126.925, 37.557],
      [126.923, 37.558],
      [126.921, 37.557],
      [126.922, 37.556],
    ]],
    15
  ),
  
  // 3. 사각형 Polygon - 강남역
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '강남역 (Polygon)',
    [[
      [127.026, 37.497],
      [127.029, 37.497],
      [127.029, 37.499],
      [127.026, 37.499],
      [127.026, 37.497],
    ]],
    10
  ),
  
  // 4. 삼각형 Polygon - 명동
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '명동 (Polygon)',
    [[
      [126.981, 37.562],
      [126.984, 37.562],
      [126.9825, 37.565],
      [126.981, 37.562],
    ]],
    12
  ),
  
  // 5. 6각형 Polygon - 이태원
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '이태원 (Polygon)',
    [[
      [126.993, 37.533],
      [126.995, 37.533],
      [126.996, 37.535],
      [126.995, 37.536],
      [126.993, 37.536],
      [126.992, 37.535],
      [126.993, 37.533],
    ]],
    8
  ),
  
  // 6. 사각형 Polygon - 잠실
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '잠실 (Polygon)',
    [[
      [127.099, 37.512],
      [127.101, 37.512],
      [127.101, 37.514],
      [127.099, 37.514],
      [127.099, 37.512],
    ]],
    15
  ),
  
  // 7. 불규칙한 Polygon - 종로
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '종로 (Polygon)',
    [[
      [126.977, 37.569],
      [126.980, 37.568],
      [126.980, 37.571],
      [126.978, 37.572],
      [126.976, 37.570],
      [126.977, 37.569],
    ]],
    12
  ),
  
  // 8. 사각형 Polygon - 신촌
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '신촌 (Polygon)',
    [[
      [126.935, 37.554],
      [126.938, 37.554],
      [126.938, 37.556],
      [126.935, 37.556],
      [126.935, 37.554],
    ]],
    10
  ),
  
  // 9. 큰 사각형 Polygon - 여의도
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '여의도 (Polygon)',
    [[
      [126.923, 37.520],
      [126.926, 37.520],
      [126.926, 37.523],
      [126.923, 37.523],
      [126.923, 37.520],
    ]],
    20
  ),
  
  // 10. 사각형 Polygon - 압구정
  generatePolygonGeofence(
    '550e8400-e29b-41d4-a716-446655440000',
    '660e8400-e29b-41d4-a716-446655440001',
    '압구정 (Polygon)',
    [[
      [127.027, 37.526],
      [127.030, 37.526],
      [127.030, 37.529],
      [127.027, 37.529],
      [127.027, 37.526],
    ]],
    10
  ),
];

// 위치 데이터 생성 (경계 내 20개)
const locationDataInside: LocationData[] = [
  // Circle 내부 위치들 (서울시청 기준, 반경 100m)
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5666, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (약 50m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5667, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (약 80m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5674, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 경계 근처 (약 90m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9781, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (동쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9779, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (서쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5663, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (남쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5667, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Circle 내부 (북쪽)' },
  
  // Polygon 내부 위치들 (서울시청 사각형 기준)
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Polygon 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5660, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Polygon 내부 (중앙)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5670, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: 'Polygon 내부 (북쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9775, accuracy: 10.0, expectedExited: false, description: 'Polygon 내부 (서쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9785, accuracy: 10.0, expectedExited: false, description: 'Polygon 내부 (동쪽)' },
  
  // 다른 Circle 내부 위치들
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5636, longitude: 126.9826, accuracy: 10.0, expectedExited: false, description: '명동 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.4980, longitude: 127.0276, accuracy: 10.0, expectedExited: false, description: '강남역 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5569, longitude: 126.9230, accuracy: 10.0, expectedExited: false, description: '홍대입구역 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5347, longitude: 126.9942, accuracy: 10.0, expectedExited: false, description: '이태원 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5133, longitude: 127.1000, accuracy: 10.0, expectedExited: false, description: '잠실 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5700, longitude: 126.9786, accuracy: 10.0, expectedExited: false, description: '종로 Circle 중심' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5668, longitude: 126.9782, accuracy: 10.0, expectedExited: false, description: 'Polygon 내부 (북동쪽)' },
];

// 위치 데이터 생성 (경계 밖 20개)
const locationDataOutside: LocationData[] = [
  // Circle 외부 위치들 (서울시청 기준, 반경 100m 초과)
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5675, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (약 150m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5680, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (약 200m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5700, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (약 500m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5673, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 경계 근처 외부 (약 110m)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9795, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (동쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9765, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (서쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5650, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (남쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5690, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Circle 외부 (북쪽)' },
  
  // Polygon 외부 위치들
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5680, longitude: 126.9785, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (북동쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5650, longitude: 126.9785, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (남동쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5650, longitude: 126.9765, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (남서쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5680, longitude: 126.9765, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (북서쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5690, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (북쪽)' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5640, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: 'Polygon 외부 (남쪽)' },
  
  // 다른 Circle 외부 위치들
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5600, longitude: 126.9826, accuracy: 10.0, expectedExited: true, description: '명동 Circle 외부' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.4950, longitude: 127.0276, accuracy: 10.0, expectedExited: true, description: '강남역 Circle 외부' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5500, longitude: 126.9230, accuracy: 10.0, expectedExited: true, description: '홍대입구역 Circle 외부' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5300, longitude: 126.9942, accuracy: 10.0, expectedExited: true, description: '이태원 Circle 외부' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5000, longitude: 127.1000, accuracy: 10.0, expectedExited: true, description: '잠실 Circle 외부' },
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5750, longitude: 126.9786, accuracy: 10.0, expectedExited: true, description: '종로 Circle 외부' },
];

// 엣지 케이스 데이터 (10개)
const edgeCases: LocationData[] = [
  // 낮은 정확도 (50m)
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5674, longitude: 126.9780, accuracy: 50.0, expectedExited: false, description: '경계 근처, 낮은 정확도 (50m)' },
  
  // 경계 정확히 (버퍼 거리 고려)
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5672, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: '경계 근처 (약 105m, 버퍼 고려)' },
  
  // 매우 먼 거리
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5700, longitude: 126.9780, accuracy: 10.0, expectedExited: true, description: '매우 먼 거리 (약 500m)' },
  
  // 매우 높은 정확도
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5675, longitude: 126.9780, accuracy: 5.0, expectedExited: true, description: '높은 정확도 (5m), 경계 밖' },
  
  // 중간 정확도
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5674, longitude: 126.9780, accuracy: 25.0, expectedExited: false, description: '중간 정확도 (25m), 경계 근처' },
  
  // 정확도 누락
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9780, expectedExited: false, description: '정확도 누락 (기본값 사용)' },
  
  // 경계선 정확히
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5671, longitude: 126.9780, accuracy: 10.0, expectedExited: false, description: '경계선 정확히 (약 110m, 버퍼+정확도 고려)' },
  
  // 매우 낮은 정확도
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5670, longitude: 126.9780, accuracy: 100.0, expectedExited: false, description: '매우 낮은 정확도 (100m)' },
  
  // 경계 밖이지만 낮은 정확도로 인해 내부로 판단될 수 있음
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5676, longitude: 126.9780, accuracy: 50.0, expectedExited: false, description: '경계 밖이지만 낮은 정확도로 내부 판단 가능' },
  
  // 정확도 0
  { patientId: '550e8400-e29b-41d4-a716-446655440000', latitude: 37.5665, longitude: 126.9780, accuracy: 0.0, expectedExited: false, description: '정확도 0 (완벽한 위치)' },
];

// 출력 디렉토리 생성
const outputDir = join(__dirname, '../tests/data');
mkdirSync(outputDir, { recursive: true });

// 파일로 저장
const files = {
  'circle_geofences.json': circleGeofences,
  'polygon_geofences.json': polygonGeofences,
  'location_data_inside.json': locationDataInside,
  'location_data_outside.json': locationDataOutside,
  'edge_cases.json': edgeCases,
};

for (const [filename, data] of Object.entries(files)) {
  const outputPath = join(outputDir, filename);
  writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf-8');
  console.log(`✅ Generated: ${filename} (${Array.isArray(data) ? data.length : 'N/A'} items)`);
}

console.log(`\n✨ Test data generation completed!`);
console.log(`📁 Output directory: ${outputDir}`);

