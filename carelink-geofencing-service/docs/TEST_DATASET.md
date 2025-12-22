# CareLink Geo-fencing Service - 테스트 데이터셋 가이드

**프로젝트명:** CareLink Geo-fencing Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 데이터셋 개요](#1-테스트-데이터셋-개요)
2. [Geo-fence 테스트 데이터](#2-geo-fence-테스트-데이터)
3. [위치 데이터 테스트 케이스](#3-위치-데이터-테스트-케이스)
4. [테스트 데이터 생성 스크립트](#4-테스트-데이터-생성-스크립트)
5. [데이터 검증](#5-데이터-검증)

---

## 1. 테스트 데이터셋 개요

### 1.1 목적

테스트 데이터셋은 Geo-fencing Service의 기능을 검증하고, 다양한 시나리오에서 시스템이 올바르게 동작하는지 확인하기 위해 사용됩니다.

### 1.2 데이터셋 구성

| 데이터셋 타입 | 설명 | 샘플 수 |
|-------------|------|---------|
| **Circle Geo-fence** | 원형 안전 구역 | 10개 |
| **Polygon Geo-fence** | 다각형 안전 구역 | 10개 |
| **위치 데이터 (경계 내)** | Geo-fence 내부 위치 | 20개 |
| **위치 데이터 (경계 밖)** | Geo-fence 외부 위치 | 20개 |
| **엣지 케이스** | 경계 근처, 정확도 낮음 등 | 10개 |

---

## 2. Geo-fence 테스트 데이터

### 2.1 Circle 타입 Geo-fence

#### 2.1.1 기본 Circle (반경 100m)

**특징:**
- 중심점: 서울시청 (37.5665, 126.9780)
- 반경: 100미터
- 버퍼 거리: 10미터

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "집 (Circle)",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.978, 37.5665]
  },
  "isActive": true,
  "bufferDistance": 10
}
```

**예상 결과:**
- 반경 100m + 버퍼 10m = 110m 이내: 이탈하지 않음
- 110m 초과: 이탈 감지

#### 2.1.2 큰 Circle (반경 500m)

**특징:**
- 중심점: 명동 (37.5636, 126.9826)
- 반경: 500미터
- 버퍼 거리: 20미터

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "명동 지역 (Circle)",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.9826, 37.5636]
  },
  "isActive": true,
  "bufferDistance": 20
}
```

#### 2.1.3 작은 Circle (반경 50m)

**특징:**
- 중심점: 강남역 (37.4980, 127.0276)
- 반경: 50미터
- 버퍼 거리: 5미터

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "강남역 (Circle)",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [127.0276, 37.4980]
  },
  "isActive": true,
  "bufferDistance": 5
}
```

---

### 2.2 Polygon 타입 Geo-fence

#### 2.2.1 사각형 Polygon

**특징:**
- 영역: 약 200m x 200m 사각형
- 중심: 서울시청 (37.5665, 126.9780)

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "집 (Polygon)",
  "type": "polygon",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[
      [126.977, 37.5655],
      [126.979, 37.5655],
      [126.979, 37.5675],
      [126.977, 37.5675],
      [126.977, 37.5655]
    ]]
  },
  "isActive": true,
  "bufferDistance": 10
}
```

**예상 결과:**
- 다각형 내부: 이탈하지 않음
- 다각형 외부: 이탈 감지

#### 2.2.2 복잡한 Polygon (5각형)

**특징:**
- 불규칙한 5각형 영역
- 중심: 홍대입구역 (37.5569, 126.9230)

**샘플 데이터:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "name": "홍대 지역 (Polygon)",
  "type": "polygon",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[
      [126.922, 37.556],
      [126.924, 37.555],
      [126.925, 37.557],
      [126.923, 37.558],
      [126.921, 37.557],
      [126.922, 37.556]
    ]]
  },
  "isActive": true,
  "bufferDistance": 15
}
```

---

## 3. 위치 데이터 테스트 케이스

### 3.1 경계 내 위치 데이터

#### 3.1.1 Circle 내부 (중심 근처)

**위치:**
- 위도: 37.5665
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: false`
- `distance: 음수` (내부 거리)

#### 3.1.2 Circle 내부 (경계 근처)

**위치:**
- 위도: 37.5674 (약 90m 떨어진 위치)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: false` (버퍼 거리 고려)
- `distance: 음수`

#### 3.1.3 Polygon 내부

**위치:**
- 위도: 37.5665 (다각형 중심)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: false`
- `distance: 음수`

---

### 3.2 경계 밖 위치 데이터

#### 3.2.1 Circle 외부 (명확한 이탈)

**위치:**
- 위도: 37.5675 (약 150m 떨어진 위치)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: true`
- `distance: 양수` (경계로부터의 거리)

#### 3.2.2 Circle 외부 (경계 근처)

**위치:**
- 위도: 37.5673 (약 110m 떨어진 위치)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: true` (버퍼 거리 + 정확도 고려)
- `distance: 양수`

#### 3.2.3 Polygon 외부

**위치:**
- 위도: 37.5680 (다각형 밖)
- 경도: 126.9785
- 정확도: 10.0m

**예상 결과:**
- `exited: true`
- `distance: 양수`

---

### 3.3 엣지 케이스

#### 3.3.1 낮은 정확도 (50m)

**위치:**
- 위도: 37.5674 (경계 근처)
- 경도: 126.9780
- 정확도: 50.0m (높은 오차)

**예상 결과:**
- 버퍼 거리 + 정확도 고려
- 더 넓은 허용 범위

#### 3.3.2 경계 정확히 (버퍼 거리 고려)

**위치:**
- 위도: 37.5672 (약 105m 떨어진 위치)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- 버퍼 거리(10m) + 정확도(10m) = 20m 고려
- 반경(100m) + 20m = 120m 이내면 이탈하지 않음

#### 3.3.3 매우 먼 거리

**위치:**
- 위도: 37.5700 (약 500m 떨어진 위치)
- 경도: 126.9780
- 정확도: 10.0m

**예상 결과:**
- `exited: true`
- `distance: 큰 양수`

---

## 4. 테스트 데이터 생성 스크립트

### 4.1 TypeScript 스크립트

**파일:** `scripts/generate_test_data.ts`

```typescript
import { writeFileSync } from 'fs';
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

function generateCircleGeofence(
  patientId: string,
  userId: string,
  name: string,
  center: [number, number],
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

// 테스트 데이터 생성
const testData = {
  circleGeofences: [
    generateCircleGeofence(
      '550e8400-e29b-41d4-a716-446655440000',
      '660e8400-e29b-41d4-a716-446655440001',
      '집 (Circle)',
      [126.978, 37.5665],
      10
    ),
    generateCircleGeofence(
      '550e8400-e29b-41d4-a716-446655440000',
      '660e8400-e29b-41d4-a716-446655440001',
      '명동 지역 (Circle)',
      [126.9826, 37.5636],
      20
    ),
  ],
  polygonGeofences: [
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
  ],
  locationData: {
    inside: [
      { latitude: 37.5665, longitude: 126.9780, accuracy: 10.0 },
      { latitude: 37.5666, longitude: 126.9780, accuracy: 10.0 },
    ],
    outside: [
      { latitude: 37.5675, longitude: 126.9780, accuracy: 10.0 },
      { latitude: 37.5680, longitude: 126.9780, accuracy: 10.0 },
    ],
  },
};

// 파일로 저장
const outputPath = join(__dirname, '../tests/data/test_data.json');
writeFileSync(outputPath, JSON.stringify(testData, null, 2));
console.log(`Test data generated: ${outputPath}`);
```

### 4.2 실행 방법

```bash
# TypeScript 컴파일 및 실행
npx ts-node scripts/generate_test_data.ts

# 또는 빌드 후 실행
npm run build
node dist/scripts/generate_test_data.js
```

---

## 5. 데이터 검증

### 5.1 GeoJSON 형식 검증

```typescript
import { featureCollection, point, polygon } from '@turf/helpers';
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon';

function validateGeoJSON(geometry: GeoJSON.Geometry): boolean {
  if (geometry.type === 'Point') {
    const coords = geometry.coordinates;
    return (
      Array.isArray(coords) &&
      coords.length === 2 &&
      typeof coords[0] === 'number' &&
      typeof coords[1] === 'number' &&
      coords[0] >= -180 &&
      coords[0] <= 180 &&
      coords[1] >= -90 &&
      coords[1] <= 90
    );
  }

  if (geometry.type === 'Polygon') {
    const coordinates = geometry.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length === 0) {
      return false;
    }

    const ring = coordinates[0];
    if (!Array.isArray(ring) || ring.length < 4) {
      return false;
    }

    // 첫 번째 점과 마지막 점이 같아야 함
    const first = ring[0];
    const last = ring[ring.length - 1];
    return first[0] === last[0] && first[1] === last[1];
  }

  return false;
}
```

### 5.2 위치 데이터 검증

```typescript
function validateLocationData(data: {
  latitude: number;
  longitude: number;
  accuracy?: number;
}): boolean {
  return (
    typeof data.latitude === 'number' &&
    data.latitude >= -90 &&
    data.latitude <= 90 &&
    typeof data.longitude === 'number' &&
    data.longitude >= -180 &&
    data.longitude <= 180 &&
    (data.accuracy === undefined ||
      (typeof data.accuracy === 'number' && data.accuracy >= 0))
  );
}
```

---

## 부록

### A. 샘플 데이터 파일

테스트 데이터는 `tests/data/` 디렉토리에 저장됩니다:

- `circle_geofences.json`: Circle 타입 Geo-fence 샘플
- `polygon_geofences.json`: Polygon 타입 Geo-fence 샘플
- `location_data_inside.json`: 경계 내 위치 데이터
- `location_data_outside.json`: 경계 밖 위치 데이터
- `edge_cases.json`: 엣지 케이스 데이터

### B. 거리 계산 참고

1도 위도 ≈ 111km
1도 경도 ≈ 111km × cos(위도)

서울 지역 (위도 37.5도):
- 1도 위도 ≈ 111km
- 1도 경도 ≈ 111km × cos(37.5°) ≈ 88km

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

