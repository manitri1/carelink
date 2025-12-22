# Geo-fencing 경보 시스템 설계 문서 (F4)

**프로젝트명:** AI 기반 치매 실종 예방·구조 플랫폼 (CareLink)  
**기능명:** Geo-fencing 경보 시스템 (F4)  
**작성일:** 2025년 11월  
**버전:** 1.0  
**참조 문서:** task.md, PRD, FRS

---

## 📋 목차

1. [시스템 개요](#1-시스템-개요)
2. [아키텍처 설계](#2-아키텍처-설계)
3. [데이터 모델](#3-데이터-모델)
4. [UI 컴포넌트 설계](#4-ui-컴포넌트-설계)
5. [Geo-fencing 엔진 설계](#5-geo-fencing-엔진-설계)
6. [실시간 경보 시스템](#6-실시간-경보-시스템)
7. [API 설계](#7-api-설계)
8. [성능 요구사항](#8-성능-요구사항)
9. [구현 계획](#9-구현-계획)
10. [테스트 계획](#10-테스트-계획)

---

## 1. 시스템 개요

### 1.1 목적

치매 환자의 안전 구역(Geo-fence)을 설정하고, 환자가 설정된 경계를 벗어날 때 즉시 보호자에게 경보를 전송하여 실종을 사전에 예방하는 시스템을 구축합니다.

### 1.2 핵심 기능

- **Geo-fence 설정:** 지도에서 안전 구역을 반경 또는 폴리곤으로 설정
- **실시간 모니터링:** 환자 위치를 지속적으로 추적하여 경계 이탈 감지
- **즉시 경보:** 경계 이탈 시 2초 이내 보호자에게 알림 전송
- **위치 오차 처리:** GPS 오차(±10m)를 고려한 정확한 이탈 감지
- **경보 로그:** 모든 경보 이벤트를 기록하여 이력 관리

### 1.3 비즈니스 가치

- **실종 예방:** 안전 구역 이탈 시 즉시 알림으로 조기 대응
- **보호자 안심:** 24시간 자동 모니터링으로 안심 제공
- **빠른 대응:** 평균 반응 시간 2초 이내로 신속한 대응 가능

---

## 2. 아키텍처 설계

### 2.1 전체 시스템 아키텍처

```
[위치 데이터 수신]
    ↓
[Geo-fencing 엔진]
    ├─ Geo-fence 조회 (환자별)
    ├─ 위치와 경계선 비교
    ├─ 거리 계산 (Haversine)
    └─ 이탈 여부 판단
    ↓
[경보 트리거]
    ├─ 이탈 감지 시
    ├─ 경보 로그 저장
    └─ 알림 전송
    ↓
[알림 시스템]
    ├─ 푸시 알림
    ├─ 이메일 알림
    └─ SMS 알림 (선택)
```

### 2.2 컴포넌트 구조

#### 2.2.1 Geo-fence 설정 계층
- **Geo-fence 설정 UI** (`/settings/geofence`)
  - 지도에서 영역 그리기 (반경/폴리곤)
  - Geo-fence 정보 입력 (이름, 설명 등)
  - GeoJSON 형식으로 저장

#### 2.2.2 Geo-fencing 엔진 계층
- **Geo-fencing 서비스**
  - 환자별 Geo-fence 조회
  - 위치와 경계선 비교 알고리즘
  - 거리 계산 (Haversine 공식)
  - 이탈 감지 로직

#### 2.2.3 경보 처리 계층
- **경보 트리거 서비스**
  - 이탈 이벤트 감지
  - 경보 로그 저장
  - 알림 큐에 이벤트 추가

#### 2.2.4 알림 계층
- **알림 서비스**
  - 다중 채널 알림 전송
  - 알림 우선순위 관리
  - 알림 전송 상태 추적

### 2.3 기술 스택

#### 프론트엔드
- **지도 라이브러리:** Leaflet (react-leaflet)
- **영역 그리기:** react-leaflet-draw
- **UI 프레임워크:** React, Next.js, shadcn-ui

#### 백엔드
- **프레임워크:** Next.js API Routes
- **지리 계산:** Turf.js (GeoJSON 처리)
- **데이터베이스:** PostgreSQL + PostGIS (Supabase)

#### 알림
- **푸시 알림:** Web Push API (또는 Firebase Cloud Messaging)
- **이메일:** SendGrid, AWS SES
- **SMS:** Twilio, AWS SNS

---

## 3. 데이터 모델

### 3.1 Geo-fence 데이터 구조

#### 3.1.1 TypeScript 인터페이스

```typescript
// src/lib/geofencing/types.ts

export type GeoFenceType = 'circle' | 'polygon';

export interface GeoFence {
  id: string;
  patientId: string;
  userId: string;  // 보호자 ID
  name: string;    // Geo-fence 이름 (예: "집", "병원")
  type: GeoFenceType;
  geometry: GeoJSON.Geometry;  // GeoJSON 형식
  isActive: boolean;
  bufferDistance?: number;  // 버퍼 거리 (미터, 기본값: 10m)
  createdAt: Date;
  updatedAt: Date;
}

// Circle 타입 Geo-fence
export interface CircleGeoFence extends GeoFence {
  type: 'circle';
  geometry: {
    type: 'Point';
    coordinates: [number, number];  // [경도, 위도]
  };
  radius: number;  // 반경 (미터)
}

// Polygon 타입 Geo-fence
export interface PolygonGeoFence extends GeoFence {
  type: 'polygon';
  geometry: {
    type: 'Polygon';
    coordinates: number[][][];  // [[[경도, 위도], ...]]
  };
}

// GeoJSON 형식 예시
export const exampleCircleGeoFence: GeoJSON.Feature = {
  type: 'Feature',
  properties: {
    name: '집',
    type: 'circle',
    radius: 100,  // 100미터 반경
  },
  geometry: {
    type: 'Point',
    coordinates: [126.978, 37.5665],  // [경도, 위도]
  },
};

export const examplePolygonGeoFence: GeoJSON.Feature = {
  type: 'Feature',
  properties: {
    name: '병원',
    type: 'polygon',
  },
  geometry: {
    type: 'Polygon',
    coordinates: [[
      [126.978, 37.5665],
      [126.979, 37.5665],
      [126.979, 37.5675],
      [126.978, 37.5675],
      [126.978, 37.5665],
    ]],
  },
};
```

#### 3.1.2 데이터베이스 스키마

```sql
-- Geo-fence 테이블
CREATE TABLE geo_fences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('circle', 'polygon')),
    geometry JSONB NOT NULL,  -- GeoJSON 형식
    radius FLOAT,  -- Circle 타입인 경우 반경 (미터)
    buffer_distance FLOAT DEFAULT 10.0,  -- 버퍼 거리 (미터)
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 인덱스
CREATE INDEX idx_geo_fences_patient_id ON geo_fences(patient_id);
CREATE INDEX idx_geo_fences_user_id ON geo_fences(user_id);
CREATE INDEX idx_geo_fences_active ON geo_fences(is_active) WHERE is_active = true;

-- PostGIS 확장 (지리 계산 최적화, 선택사항)
-- CREATE EXTENSION IF NOT EXISTS postgis;
-- ALTER TABLE geo_fences ADD COLUMN geometry_postgis GEOMETRY;
```

### 3.2 경보 로그 데이터 구조

#### 3.2.1 TypeScript 인터페이스

```typescript
export type AlertType = 'geofence_exit' | 'geofence_enter';

export interface GeofenceAlert {
  id: string;
  patientId: string;
  geoFenceId: string;
  alertType: AlertType;
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
  };
  distance: number;  // 경계선으로부터의 거리 (미터)
  timestamp: Date;
  notificationSent: boolean;
  notificationChannels: string[];  // ['push', 'email', 'sms']
  createdAt: Date;
}
```

#### 3.2.2 데이터베이스 스키마

```sql
-- 경보 로그 테이블
CREATE TABLE geofence_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    geo_fence_id UUID NOT NULL REFERENCES geo_fences(id) ON DELETE CASCADE,
    alert_type VARCHAR(20) NOT NULL CHECK (alert_type IN ('geofence_exit', 'geofence_enter')),
    latitude FLOAT NOT NULL,
    longitude FLOAT NOT NULL,
    accuracy FLOAT,
    distance FLOAT NOT NULL,  -- 경계선으로부터의 거리 (미터)
    timestamp TIMESTAMPTZ NOT NULL,
    notification_sent BOOLEAN DEFAULT false,
    notification_channels TEXT[],  -- ['push', 'email', 'sms']
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 인덱스
CREATE INDEX idx_geofence_alerts_patient_id ON geofence_alerts(patient_id);
CREATE INDEX idx_geofence_alerts_timestamp ON geofence_alerts(timestamp DESC);
CREATE INDEX idx_geofence_alerts_geo_fence_id ON geofence_alerts(geo_fence_id);
```

---

## 4. UI 컴포넌트 설계

### 4.1 Geo-fence 설정 컴포넌트

#### 4.1.1 컴포넌트 구조

```typescript
// src/components/geofencing/geofence-editor.tsx

'use client';

import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, useMapEvents, Circle, Polygon } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import 'leaflet-draw/dist/leaflet.draw.css';
import type { GeoFence } from '@/lib/geofencing/types';

interface GeoFenceEditorProps {
  patientId: string;
  existingGeoFences?: GeoFence[];
  onSave: (geoFence: GeoFence) => Promise<void>;
  onCancel: () => void;
}

export function GeoFenceEditor({
  patientId,
  existingGeoFences = [],
  onSave,
  onCancel,
}: GeoFenceEditorProps) {
  const [drawingMode, setDrawingMode] = useState<'circle' | 'polygon' | null>(null);
  const [drawnShapes, setDrawnShapes] = useState<L.Layer[]>([]);
  const [geoFenceName, setGeoFenceName] = useState('');
  
  // 기존 Geo-fence 표시
  // 새로 그린 영역 저장
  // 폼 제출 처리
}
```

#### 4.1.2 지도에서 영역 그리기

```typescript
// react-leaflet-draw를 사용한 영역 그리기
import { EditControl } from 'react-leaflet-draw';

const drawOptions = {
  position: 'topright',
  draw: {
    circle: true,        // 원 그리기
    circlemarker: false,
    polygon: true,       // 폴리곤 그리기
    rectangle: false,    // 사각형은 polygon으로 대체
    marker: false,
    polyline: false,
  },
  edit: {
    featureGroup: drawnItems,
    remove: true,
  },
};

<MapContainer>
  <EditControl
    position="topright"
    onCreated={(e) => handleDrawCreated(e)}
    onEdited={(e) => handleDrawEdited(e)}
    onDeleted={(e) => handleDrawDeleted(e)}
    draw={drawOptions.draw}
    edit={drawOptions.edit}
  />
</MapContainer>
```

#### 4.1.3 GeoJSON 변환

```typescript
function convertLeafletLayerToGeoJSON(layer: L.Layer): GeoJSON.Feature {
  if (layer instanceof L.Circle) {
    const center = layer.getLatLng();
    const radius = layer.getRadius();
    
    return {
      type: 'Feature',
      properties: {
        type: 'circle',
        radius: radius,
      },
      geometry: {
        type: 'Point',
        coordinates: [center.lng, center.lat],  // [경도, 위도]
      },
    };
  } else if (layer instanceof L.Polygon) {
    const latlngs = layer.getLatLngs()[0] as L.LatLng[];
    const coordinates = latlngs.map(latlng => [latlng.lng, latlng.lat]);
    coordinates.push(coordinates[0]);  // 폴리곤 닫기
    
    return {
      type: 'Feature',
      properties: {
        type: 'polygon',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [coordinates],
      },
    };
  }
  
  throw new Error('Unsupported layer type');
}
```

### 4.2 Geo-fence 목록 컴포넌트

```typescript
// src/components/geofencing/geofence-list.tsx

interface GeoFenceListProps {
  patientId: string;
  geoFences: GeoFence[];
  onEdit: (geoFence: GeoFence) => void;
  onDelete: (geoFenceId: string) => void;
  onToggleActive: (geoFenceId: string, isActive: boolean) => void;
}

export function GeoFenceList({ ... }: GeoFenceListProps) {
  // Geo-fence 목록 표시
  // 활성화/비활성화 토글
  // 수정/삭제 버튼
}
```

### 4.3 지도에 Geo-fence 표시

```typescript
// src/components/dashboard/map-view-client.tsx에 추가

import { Circle, Polygon } from 'react-leaflet';

// Geo-fence 표시
{geoFences.map((fence) => {
  if (fence.type === 'circle') {
    const center = [fence.geometry.coordinates[1], fence.geometry.coordinates[0]];
    return (
      <Circle
        key={fence.id}
        center={center}
        radius={fence.radius}
        pathOptions={{
          color: fence.isActive ? '#ef4444' : '#94a3b8',
          fillColor: fence.isActive ? '#ef4444' : '#94a3b8',
          fillOpacity: 0.2,
          weight: 2,
        }}
      >
        <Popup>
          <div>
            <p className="font-semibold">{fence.name}</p>
            <p>반경: {fence.radius}m</p>
            <p>상태: {fence.isActive ? '활성' : '비활성'}</p>
          </div>
        </Popup>
      </Circle>
    );
  } else if (fence.type === 'polygon') {
    const positions = fence.geometry.coordinates[0].map(
      coord => [coord[1], coord[0]]  // [위도, 경도]
    );
    return (
      <Polygon
        key={fence.id}
        positions={positions}
        pathOptions={{
          color: fence.isActive ? '#ef4444' : '#94a3b8',
          fillColor: fence.isActive ? '#ef4444' : '#94a3b8',
          fillOpacity: 0.2,
          weight: 2,
        }}
      >
        <Popup>
          <div>
            <p className="font-semibold">{fence.name}</p>
            <p>상태: {fence.isActive ? '활성' : '비활성'}</p>
          </div>
        </Popup>
      </Polygon>
    );
  }
  return null;
})}
```

---

## 5. Geo-fencing 엔진 설계

### 5.1 거리 계산 알고리즘

#### 5.1.1 Haversine 공식

```typescript
// src/lib/geofencing/distance.ts

/**
 * Haversine 공식을 사용한 두 지점 간 거리 계산
 * 
 * @param lat1 첫 번째 지점의 위도
 * @param lon1 첫 번째 지점의 경도
 * @param lat2 두 번째 지점의 위도
 * @param lon2 두 번째 지점의 경도
 * @returns 거리 (미터)
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // 지구 반지름 (미터)
  
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
```

### 5.2 Circle Geo-fence 이탈 감지

```typescript
// src/lib/geofencing/engine.ts

import { calculateDistance } from './distance';
import type { CircleGeoFence, LocationLog } from './types';

/**
 * Circle 타입 Geo-fence 이탈 감지
 * 
 * @param location 환자 현재 위치
 * @param geoFence Circle Geo-fence
 * @param bufferDistance 버퍼 거리 (미터, 기본값: 10m)
 * @returns 이탈 여부 및 거리
 */
export function checkCircleGeoFenceExit(
  location: { latitude: number; longitude: number; accuracy?: number },
  geoFence: CircleGeoFence,
  bufferDistance: number = 10
): {
  isInside: boolean;
  isExited: boolean;
  distance: number;
  distanceFromBoundary: number;
} {
  const center = geoFence.geometry.coordinates;
  const centerLat = center[1];  // 위도
  const centerLon = center[0];  // 경도
  
  // 중심점과 현재 위치 간 거리 계산
  const distance = calculateDistance(
    centerLat,
    centerLon,
    location.latitude,
    location.longitude
  );
  
  // 위치 정확도를 고려한 버퍼 적용
  const accuracyBuffer = location.accuracy || 0;
  const totalBuffer = bufferDistance + accuracyBuffer;
  
  // 경계선으로부터의 거리 (음수: 내부, 양수: 외부)
  const distanceFromBoundary = distance - geoFence.radius;
  
  // 이탈 여부 판단 (버퍼 고려)
  const isInside = distance <= geoFence.radius + totalBuffer;
  const isExited = !isInside && distanceFromBoundary > totalBuffer;
  
  return {
    isInside,
    isExited,
    distance,
    distanceFromBoundary,
  };
}
```

### 5.3 Polygon Geo-fence 이탈 감지

```typescript
/**
 * Point-in-Polygon 알고리즘 (Ray Casting)
 * 
 * @param point 테스트할 점 [경도, 위도]
 * @param polygon 폴리곤 좌표 배열 [[경도, 위도], ...]
 * @returns 점이 폴리곤 내부에 있는지 여부
 */
export function isPointInPolygon(
  point: [number, number],
  polygon: number[][]
): boolean {
  const [x, y] = point;
  let inside = false;
  
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    
    if (intersect) inside = !inside;
  }
  
  return inside;
}

/**
 * Polygon 타입 Geo-fence 이탈 감지
 * 
 * @param location 환자 현재 위치
 * @param geoFence Polygon Geo-fence
 * @param bufferDistance 버퍼 거리 (미터)
 * @returns 이탈 여부 및 거리
 */
export function checkPolygonGeoFenceExit(
  location: { latitude: number; longitude: number; accuracy?: number },
  geoFence: PolygonGeoFence,
  bufferDistance: number = 10
): {
  isInside: boolean;
  isExited: boolean;
  distance: number;
  distanceFromBoundary: number;
} {
  const point: [number, number] = [location.longitude, location.latitude];
  const polygon = geoFence.geometry.coordinates[0];
  
  // 기본 Point-in-Polygon 체크
  let isInside = isPointInPolygon(point, polygon);
  
  // 버퍼를 고려한 체크 (간단한 버퍼는 폴리곤 확장으로 구현)
  // 정확한 버퍼 처리는 Turf.js 사용 권장
  const accuracyBuffer = location.accuracy || 0;
  const totalBuffer = bufferDistance + accuracyBuffer;
  
  // 버퍼 적용 (간단한 구현: 각 꼭짓점에서 버퍼 거리만큼 확장)
  // 실제로는 Turf.js의 buffer 함수 사용 권장
  
  // 경계선으로부터의 최소 거리 계산
  const distanceFromBoundary = calculateDistanceToPolygonBoundary(
    point,
    polygon
  );
  
  // 버퍼를 고려한 이탈 판단
  const isExited = !isInside && distanceFromBoundary > totalBuffer;
  
  return {
    isInside: isInside || distanceFromBoundary <= totalBuffer,
    isExited,
    distance: 0,  // 폴리곤의 경우 중심점 개념이 없음
    distanceFromBoundary,
  };
}

/**
 * 점에서 폴리곤 경계선까지의 최소 거리 계산
 */
function calculateDistanceToPolygonBoundary(
  point: [number, number],
  polygon: number[][]
): number {
  let minDistance = Infinity;
  
  for (let i = 0; i < polygon.length; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % polygon.length];
    
    // 선분에서 점까지의 최소 거리 계산
    const distance = pointToLineSegmentDistance(
      point,
      [p1, p2]
    );
    
    minDistance = Math.min(minDistance, distance);
  }
  
  return minDistance;
}

/**
 * 점에서 선분까지의 최소 거리 계산
 */
function pointToLineSegmentDistance(
  point: [number, number],
  segment: [number[], number[]]
): number {
  const [px, py] = point;
  const [[x1, y1], [x2, y2]] = segment;
  
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;
  
  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;
  
  if (lenSq !== 0) param = dot / lenSq;
  
  let xx, yy;
  
  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }
  
  const dx = px - xx;
  const dy = py - yy;
  
  return Math.sqrt(dx * dx + dy * dy) * 111000; // 대략적인 미터 변환
}
```

### 5.4 통합 Geo-fencing 엔진

```typescript
// src/lib/geofencing/engine.ts

import type { GeoFence, LocationLog } from './types';
import { checkCircleGeoFenceExit } from './circle';
import { checkPolygonGeoFenceExit } from './polygon';

/**
 * Geo-fence 이탈 감지 메인 함수
 * 
 * @param location 환자 현재 위치
 * @param geoFences 활성화된 Geo-fence 목록
 * @returns 이탈 감지 결과
 */
export async function checkGeoFenceExit(
  location: LocationLog,
  geoFences: GeoFence[]
): Promise<{
  exited: boolean;
  exitedGeoFences: GeoFence[];
  alerts: Array<{
    geoFenceId: string;
    distance: number;
    distanceFromBoundary: number;
  }>;
}> {
  const activeGeoFences = geoFences.filter(f => f.isActive);
  const exitedGeoFences: GeoFence[] = [];
  const alerts: Array<{
    geoFenceId: string;
    distance: number;
    distanceFromBoundary: number;
  }> = [];

  for (const geoFence of activeGeoFences) {
    let result;
    
    if (geoFence.type === 'circle') {
      result = checkCircleGeoFenceExit(
        { latitude: location.latitude, longitude: location.longitude },
        geoFence as CircleGeoFence,
        geoFence.bufferDistance || 10
      );
    } else if (geoFence.type === 'polygon') {
      result = checkPolygonGeoFenceExit(
        { latitude: location.latitude, longitude: location.longitude },
        geoFence as PolygonGeoFence,
        geoFence.bufferDistance || 10
      );
    } else {
      continue;
    }

    if (result.isExited) {
      exitedGeoFences.push(geoFence);
      alerts.push({
        geoFenceId: geoFence.id,
        distance: result.distance,
        distanceFromBoundary: result.distanceFromBoundary,
      });
    }
  }

  return {
    exited: exitedGeoFences.length > 0,
    exitedGeoFences,
    alerts,
  };
}
```

### 5.5 위치 오차 처리

```typescript
/**
 * 위치 정확도를 고려한 버퍼 적용
 * 
 * GPS 오차: ±10m (기본값)
 * 위치 정확도: accuracy 필드 값
 * 총 버퍼 = 기본 버퍼 + 위치 정확도
 */
export function applyAccuracyBuffer(
  baseBuffer: number,
  locationAccuracy?: number
): number {
  const defaultAccuracy = 10; // 기본 GPS 오차 (미터)
  const accuracy = locationAccuracy || defaultAccuracy;
  
  // 위치 정확도가 클수록 더 큰 버퍼 적용
  return baseBuffer + accuracy;
}

/**
 * 이탈 감지 시 위치 오차를 고려한 재확인
 * 
 * 연속된 2-3개의 위치 데이터가 모두 경계 밖에 있어야 이탈로 판단
 */
export function confirmExitWithAccuracy(
  recentLocations: LocationLog[],
  geoFence: GeoFence,
  minConfirmations: number = 2
): boolean {
  if (recentLocations.length < minConfirmations) {
    return false;
  }

  const confirmations = recentLocations.filter(loc => {
    const result = checkGeoFenceExit(loc, [geoFence]);
    return result.exited;
  });

  return confirmations.length >= minConfirmations;
}
```

---

## 6. 실시간 경보 시스템

### 6.1 경보 트리거 로직

```typescript
// src/lib/geofencing/alert-trigger.ts

import { checkGeoFenceExit } from './engine';
import { saveGeofenceAlert } from './db';
import { sendNotification } from '@/lib/notifications';

/**
 * 위치 데이터 수신 시 Geo-fence 이탈 체크 및 경보 트리거
 * 
 * @param locationLog 위치 로그
 */
export async function triggerGeofenceCheck(
  locationLog: LocationLog
): Promise<void> {
  try {
    // 환자의 활성화된 Geo-fence 조회
    const geoFences = await findActiveGeoFencesByPatientId(locationLog.patientId);
    
    if (geoFences.length === 0) {
      return; // Geo-fence가 없으면 체크 불필요
    }

    // 이탈 감지
    const result = await checkGeoFenceExit(locationLog, geoFences);

    if (result.exited) {
      // 경보 로그 저장
      for (const alert of result.alerts) {
        const geoFence = result.exitedGeoFences.find(
          f => f.id === alert.geoFenceId
        );
        
        if (!geoFence) continue;

        // 경보 로그 저장
        const alertLog = await saveGeofenceAlert({
          patientId: locationLog.patientId,
          geoFenceId: geoFence.id,
          alertType: 'geofence_exit',
          location: {
            latitude: locationLog.latitude,
            longitude: locationLog.longitude,
            accuracy: locationLog.accuracy,
          },
          distance: alert.distance,
          timestamp: locationLog.timestamp,
        });

        // 알림 전송
        await sendGeofenceAlertNotification({
          patientId: locationLog.patientId,
          geoFence: geoFence,
          location: locationLog,
          alertLog: alertLog,
        });
      }
    }
  } catch (error) {
    console.error('[Geo-fencing] 경보 트리거 오류:', error);
    // 에러 로깅 및 알림
  }
}
```

### 6.2 알림 전송

```typescript
// src/lib/geofencing/notifications.ts

interface GeofenceAlertNotification {
  patientId: string;
  geoFence: GeoFence;
  location: LocationLog;
  alertLog: GeofenceAlert;
}

/**
 * Geo-fence 이탈 알림 전송
 */
export async function sendGeofenceAlertNotification(
  data: GeofenceAlertNotification
): Promise<void> {
  const { patientId, geoFence, location, alertLog } = data;
  
  // 환자 정보 조회
  const patient = await findPatientById(patientId);
  if (!patient) return;

  // 보호자 정보 조회
  const caregiver = await findUserById(patient.userId);
  if (!caregiver) return;

  // 알림 메시지 생성
  const message = {
    title: '⚠️ 안전 구역 이탈 알림',
    body: `${patient.name}님이 "${geoFence.name}" 안전 구역을 벗어났습니다.`,
    data: {
      type: 'geofence_exit',
      patientId,
      geoFenceId: geoFence.id,
      location: {
        latitude: location.latitude,
        longitude: location.longitude,
      },
      timestamp: location.timestamp.toISOString(),
    },
  };

  // 다중 채널 알림 전송
  const channels: string[] = [];
  
  // 푸시 알림
  try {
    await sendPushNotification(caregiver.id, message);
    channels.push('push');
  } catch (error) {
    console.error('[Geo-fencing] 푸시 알림 실패:', error);
  }

  // 이메일 알림
  if (caregiver.email) {
    try {
      await sendEmailNotification(caregiver.email, {
        subject: message.title,
        body: message.body,
        ...message.data,
      });
      channels.push('email');
    } catch (error) {
      console.error('[Geo-fencing] 이메일 알림 실패:', error);
    }
  }

  // SMS 알림 (선택사항)
  if (patient.emergencyPhone) {
    try {
      await sendSMSNotification(patient.emergencyPhone, {
        message: `${message.title}\n${message.body}`,
      });
      channels.push('sms');
    } catch (error) {
      console.error('[Geo-fencing] SMS 알림 실패:', error);
    }
  }

  // 알림 전송 상태 업데이트
  await updateGeofenceAlert(alertLog.id, {
    notificationSent: true,
    notificationChannels: channels,
  });
}
```

### 6.3 위치 데이터 수신 시 자동 체크

```typescript
// src/app/api/location/receive/route.ts에 추가

import { triggerGeofenceCheck } from '@/lib/geofencing/alert-trigger';

export async function POST(request: NextRequest) {
  try {
    // ... 기존 위치 데이터 저장 로직 ...
    
    const locationLog = await saveLocationData(smartTagData);
    
    // Geo-fence 이탈 체크 (비동기, 블로킹하지 않음)
    triggerGeofenceCheck(locationLog).catch(error => {
      console.error('[Location Receive] Geo-fence 체크 오류:', error);
      // 에러가 발생해도 위치 데이터 저장은 성공으로 처리
    });
    
    return NextResponse.json({ success: true, locationLog }, { status: 201 });
  } catch (error) {
    // ... 에러 처리 ...
  }
}
```

---

## 7. API 설계

### 7.1 Geo-fence 관리 API

#### 7.1.1 Geo-fence 생성: `POST /api/geofences`

**요청:**

```json
{
  "patientId": "patient-uuid",
  "name": "집",
  "type": "circle",
  "geometry": {
    "type": "Point",
    "coordinates": [126.978, 37.5665]
  },
  "radius": 100,
  "bufferDistance": 10,
  "isActive": true
}
```

**응답:**

```json
{
  "success": true,
  "geoFence": {
    "id": "geofence-uuid",
    "patientId": "patient-uuid",
    "name": "집",
    "type": "circle",
    "geometry": { ... },
    "radius": 100,
    "bufferDistance": 10,
    "isActive": true,
    "createdAt": "2025-11-15T10:30:00Z"
  }
}
```

#### 7.1.2 Geo-fence 목록 조회: `GET /api/geofences?patientId={patientId}`

**응답:**

```json
{
  "success": true,
  "geoFences": [
    {
      "id": "geofence-uuid-1",
      "patientId": "patient-uuid",
      "name": "집",
      "type": "circle",
      "geometry": { ... },
      "radius": 100,
      "isActive": true
    },
    {
      "id": "geofence-uuid-2",
      "patientId": "patient-uuid",
      "name": "병원",
      "type": "polygon",
      "geometry": { ... },
      "isActive": true
    }
  ]
}
```

#### 7.1.3 Geo-fence 수정: `PATCH /api/geofences/{geoFenceId}`

**요청:**

```json
{
  "name": "집 (수정)",
  "radius": 150,
  "isActive": false
}
```

#### 7.1.4 Geo-fence 삭제: `DELETE /api/geofences/{geoFenceId}`

### 7.2 경보 로그 API

#### 7.2.1 경보 로그 조회: `GET /api/geofences/alerts?patientId={patientId}`

**쿼리 파라미터:**
- `patientId`: 환자 ID (필수)
- `startDate`: 시작 날짜 (선택)
- `endDate`: 종료 날짜 (선택)
- `limit`: 조회 개수 (기본값: 50)

**응답:**

```json
{
  "success": true,
  "alerts": [
    {
      "id": "alert-uuid",
      "patientId": "patient-uuid",
      "geoFenceId": "geofence-uuid",
      "geoFenceName": "집",
      "alertType": "geofence_exit",
      "location": {
        "latitude": 37.5670,
        "longitude": 126.9790,
        "accuracy": 10
      },
      "distance": 105.5,
      "timestamp": "2025-11-15T10:30:00Z",
      "notificationSent": true,
      "notificationChannels": ["push", "email"]
    }
  ],
  "total": 10
}
```

### 7.3 구현 예시

```typescript
// src/app/api/geofences/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { verifyAccessToken } from '@/lib/auth/jwt';
import {
  createGeoFence,
  findGeoFencesByPatientId,
} from '@/lib/geofencing/db';

export async function POST(request: NextRequest) {
  try {
    // 인증 확인
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    // 요청 본문 파싱
    const body = await request.json();
    const { patientId, name, type, geometry, radius, bufferDistance, isActive } = body;

    // 권한 확인: 자신의 환자만 Geo-fence 생성 가능
    const patient = await findPatientById(patientId);
    if (!patient || patient.userId !== payload.userId) {
      return NextResponse.json(
        { error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // Geo-fence 생성
    const geoFence = await createGeoFence({
      patientId,
      userId: payload.userId,
      name,
      type,
      geometry,
      radius,
      bufferDistance: bufferDistance || 10,
      isActive: isActive !== undefined ? isActive : true,
    });

    return NextResponse.json(
      { success: true, geoFence },
      { status: 201 }
    );
  } catch (error) {
    console.error('[Geo-fence API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Geo-fence 생성 실패',
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // 인증 확인
    const authHeader = request.headers.get('authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: '인증 토큰이 필요합니다.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyAccessToken(token);

    // 쿼리 파라미터
    const { searchParams } = new URL(request.url);
    const patientId = searchParams.get('patientId');

    if (!patientId) {
      return NextResponse.json(
        { error: 'patientId가 필요합니다.' },
        { status: 400 }
      );
    }

    // 권한 확인
    const patient = await findPatientById(patientId);
    if (!patient || patient.userId !== payload.userId) {
      return NextResponse.json(
        { error: '접근 권한이 없습니다.' },
        { status: 403 }
      );
    }

    // Geo-fence 목록 조회
    const geoFences = await findGeoFencesByPatientId(patientId);

    return NextResponse.json(
      { success: true, geoFences },
      { status: 200 }
    );
  } catch (error) {
    console.error('[Geo-fence API] 오류:', error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : 'Geo-fence 조회 실패',
      },
      { status: 500 }
    );
  }
}
```

---

## 8. 성능 요구사항

### 8.1 시스템 성능 요구사항

| 항목 | 요구사항 | 측정 방법 |
|------|----------|----------|
| **경보 반응 시간** | ≤ 2초 | 위치 데이터 수신부터 알림 전송까지 |
| **Geo-fence 체크 시간** | ≤ 100ms | 단일 위치에 대한 모든 Geo-fence 체크 |
| **알림 전송 성공률** | ≥ 95% | 푸시 알림 전송 성공률 |
| **동시 처리 능력** | ≥ 50 req/s | 동시 위치 데이터 처리 |
| **데이터베이스 쿼리 시간** | ≤ 50ms | Geo-fence 조회 쿼리 |

### 8.2 위치 오차 처리 요구사항

- **GPS 오차 허용 범위:** ±10m (기본값)
- **위치 정확도 반영:** `accuracy` 필드 값 사용
- **버퍼 적용:** 기본 버퍼 + 위치 정확도
- **재확인 로직:** 연속 2-3개 위치 데이터로 이탈 확인

### 8.3 알림 채널 요구사항

- **푸시 알림:** 즉시 전송, 성공률 ≥ 95%
- **이메일 알림:** 5분 이내 전송
- **SMS 알림:** 1분 이내 전송 (선택사항)

---

## 9. 구현 계획

### 9.1 Phase 1: 데이터 모델 및 API 구축 (1주)

#### 작업 항목
- [ ] 데이터베이스 스키마 설계 및 마이그레이션
  - `geo_fences` 테이블
  - `geofence_alerts` 테이블
- [ ] TypeScript 타입 정의
- [ ] 데이터베이스 함수 구현
  - `createGeoFence`
  - `findGeoFencesByPatientId`
  - `updateGeoFence`
  - `deleteGeoFence`
  - `saveGeofenceAlert`
- [ ] API 엔드포인트 구현
  - `POST /api/geofences`
  - `GET /api/geofences`
  - `PATCH /api/geofences/[id]`
  - `DELETE /api/geofences/[id]`

#### 산출물
- 데이터베이스 마이그레이션 파일
- 타입 정의 파일 (`src/lib/geofencing/types.ts`)
- 데이터베이스 함수 (`src/lib/geofencing/db.ts`)
- API 라우트 파일

### 9.2 Phase 2: Geo-fencing 엔진 구현 (1-2주)

#### 작업 항목
- [ ] 거리 계산 함수 구현 (Haversine)
- [ ] Circle Geo-fence 이탈 감지 구현
- [ ] Polygon Geo-fence 이탈 감지 구현
  - Point-in-Polygon 알고리즘
  - 경계선까지 거리 계산
- [ ] 위치 오차 처리 로직 구현
- [ ] 통합 Geo-fencing 엔진 구현

#### 산출물
- Geo-fencing 엔진 모듈 (`src/lib/geofencing/engine.ts`)
- 거리 계산 유틸리티 (`src/lib/geofencing/distance.ts`)
- 단위 테스트

### 9.3 Phase 3: UI 컴포넌트 구현 (2주)

#### 작업 항목
- [ ] react-leaflet-draw 설치 및 설정
- [ ] Geo-fence 편집기 컴포넌트 구현
  - 지도에서 원 그리기
  - 지도에서 폴리곤 그리기
  - GeoJSON 변환
- [ ] Geo-fence 목록 컴포넌트 구현
- [ ] 지도에 Geo-fence 표시 기능 추가
- [ ] Geo-fence 설정 페이지 구현 (`/settings/geofence`)

#### 산출물
- Geo-fence 편집기 컴포넌트 (`src/components/geofencing/geofence-editor.tsx`)
- Geo-fence 목록 컴포넌트 (`src/components/geofencing/geofence-list.tsx`)
- Geo-fence 설정 페이지 (`src/app/settings/geofence/page.tsx`)

### 9.4 Phase 4: 경보 시스템 구현 (1-2주)

#### 작업 항목
- [ ] 경보 트리거 로직 구현
- [ ] 위치 데이터 수신 시 자동 체크 연동
- [ ] 경보 로그 저장 구현
- [ ] 알림 전송 서비스 구현
  - 푸시 알림
  - 이메일 알림
  - SMS 알림 (선택사항)

#### 산출물
- 경보 트리거 서비스 (`src/lib/geofencing/alert-trigger.ts`)
- 알림 전송 서비스 (`src/lib/geofencing/notifications.ts`)
- 경보 로그 API (`src/app/api/geofences/alerts/route.ts`)

### 9.5 Phase 5: 통합 및 테스트 (1주)

#### 작업 항목
- [ ] 전체 시스템 통합 테스트
- [ ] 성능 테스트
- [ ] 알림 전송 성공률 확인
- [ ] UI/UX 개선

#### 산출물
- 통합 테스트 스위트
- 성능 테스트 리포트
- 사용자 가이드

---

## 10. 테스트 계획

### 10.1 단위 테스트

#### 10.1.1 거리 계산 테스트

```typescript
describe('calculateDistance', () => {
  it('should calculate distance between two points correctly', () => {
    // 서울시청 좌표
    const lat1 = 37.5665;
    const lon1 = 126.978;
    
    // 명동 좌표 (약 1km 거리)
    const lat2 = 37.5636;
    const lon2 = 126.9826;
    
    const distance = calculateDistance(lat1, lon1, lat2, lon2);
    
    // 약 1km (오차 허용: ±100m)
    expect(distance).toBeGreaterThan(900);
    expect(distance).toBeLessThan(1100);
  });
});
```

#### 10.1.2 Circle Geo-fence 테스트

```typescript
describe('checkCircleGeoFenceExit', () => {
  it('should detect exit when point is outside circle', () => {
    const geoFence: CircleGeoFence = {
      id: 'test-1',
      patientId: 'patient-1',
      userId: 'user-1',
      name: '테스트',
      type: 'circle',
      geometry: {
        type: 'Point',
        coordinates: [126.978, 37.5665], // 서울시청
      },
      radius: 100, // 100미터 반경
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    // 경계 밖 위치 (약 150m 거리)
    const location = {
      latitude: 37.5675,
      longitude: 126.978,
      accuracy: 10,
    };
    
    const result = checkCircleGeoFenceExit(location, geoFence);
    
    expect(result.isExited).toBe(true);
    expect(result.distance).toBeGreaterThan(100);
  });
});
```

#### 10.1.3 Polygon Geo-fence 테스트

```typescript
describe('checkPolygonGeoFenceExit', () => {
  it('should detect exit when point is outside polygon', () => {
    const geoFence: PolygonGeoFence = {
      id: 'test-2',
      patientId: 'patient-1',
      userId: 'user-1',
      name: '테스트 폴리곤',
      type: 'polygon',
      geometry: {
        type: 'Polygon',
        coordinates: [[
          [126.978, 37.5665],
          [126.979, 37.5665],
          [126.979, 37.5675],
          [126.978, 37.5675],
          [126.978, 37.5665],
        ]],
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    // 폴리곤 밖 위치
    const location = {
      latitude: 37.5680,
      longitude: 126.9785,
      accuracy: 10,
    };
    
    const result = checkPolygonGeoFenceExit(location, geoFence);
    
    expect(result.isExited).toBe(true);
  });
});
```

### 10.2 통합 테스트

#### 10.2.1 경보 트리거 테스트

```typescript
describe('triggerGeofenceCheck', () => {
  it('should trigger alert when patient exits geofence', async () => {
    // Geo-fence 생성
    const geoFence = await createGeoFence({
      patientId: 'test-patient',
      userId: 'test-user',
      name: '테스트',
      type: 'circle',
      geometry: { type: 'Point', coordinates: [126.978, 37.5665] },
      radius: 100,
    });
    
    // 경계 밖 위치 데이터 생성
    const locationLog: LocationLog = {
      id: 'location-1',
      patientId: 'test-patient',
      deviceId: 'device-1',
      latitude: 37.5675, // 경계 밖
      longitude: 126.978,
      timestamp: new Date(),
      batteryLevel: 85,
      createdAt: new Date(),
    };
    
    // 경보 트리거
    await triggerGeofenceCheck(locationLog);
    
    // 경보 로그 확인
    const alerts = await findGeofenceAlertsByPatientId('test-patient');
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0].alertType).toBe('geofence_exit');
  });
});
```

### 10.3 성능 테스트

#### 10.3.1 경보 반응 시간 테스트

```typescript
describe('Alert Response Time', () => {
  it('should trigger alert within 2 seconds', async () => {
    const startTime = Date.now();
    
    await triggerGeofenceCheck(locationLog);
    
    const elapsedTime = Date.now() - startTime;
    
    expect(elapsedTime).toBeLessThan(2000); // 2초 이내
  });
});
```

#### 10.3.2 동시 처리 테스트

```typescript
describe('Concurrent Processing', () => {
  it('should handle 50 concurrent location updates', async () => {
    const promises = Array.from({ length: 50 }, (_, i) => {
      const locationLog = createTestLocationLog(i);
      return triggerGeofenceCheck(locationLog);
    });
    
    const results = await Promise.all(promises);
    
    expect(results.every(r => r !== undefined)).toBe(true);
  });
});
```

---

## 11. 배포 및 운영

### 11.1 알림 서비스 설정

#### 11.1.1 푸시 알림 설정

```typescript
// Web Push API 사용
// src/lib/notifications/push.ts

export async function sendPushNotification(
  userId: string,
  message: { title: string; body: string; data?: any }
): Promise<void> {
  // 사용자의 푸시 구독 정보 조회
  const subscription = await getPushSubscription(userId);
  
  if (!subscription) {
    throw new Error('Push subscription not found');
  }
  
  // 푸시 알림 전송
  await webpush.sendNotification(subscription, JSON.stringify(message));
}
```

#### 11.1.2 이메일 알림 설정

```typescript
// SendGrid 또는 AWS SES 사용
// src/lib/notifications/email.ts

export async function sendEmailNotification(
  email: string,
  data: { subject: string; body: string; [key: string]: any }
): Promise<void> {
  // 이메일 전송 서비스 호출
  await emailService.send({
    to: email,
    subject: data.subject,
    html: generateEmailTemplate(data),
  });
}
```

### 11.2 모니터링 및 로깅

#### 11.2.1 경보 이벤트 로깅

```typescript
// 모든 경보 이벤트 로깅
console.log('[Geo-fencing] 경보 발생:', {
  patientId,
  geoFenceId,
  alertType,
  timestamp: new Date().toISOString(),
  location: { latitude, longitude },
  distance,
});
```

#### 11.2.2 성능 메트릭 수집

```typescript
// 경보 반응 시간 측정
const startTime = performance.now();
await triggerGeofenceCheck(locationLog);
const elapsedTime = performance.now() - startTime;

// 메트릭 저장
await saveMetric({
  type: 'geofence_check_latency',
  value: elapsedTime,
  timestamp: new Date(),
});
```

### 11.3 운영 체크리스트

#### 배포 전 확인사항
- [ ] 데이터베이스 마이그레이션 완료
- [ ] Geo-fencing 엔진 단위 테스트 통과
- [ ] 알림 서비스 설정 완료
- [ ] 성능 테스트 통과 (반응 시간 ≤ 2초)
- [ ] 에러 처리 및 로깅 구현 확인

#### 배포 후 모니터링
- [ ] 경보 반응 시간 모니터링
- [ ] 알림 전송 성공률 추적
- [ ] False Positive Rate 모니터링
- [ ] 시스템 리소스 사용량 모니터링
- [ ] 사용자 피드백 수집

---

## 12. 참고 자료

### 12.1 관련 문서
- [작업 계획서](./task.md)
- [AI 배회 패턴 분석 시스템](./AI_WANDERING_PATTERN_DESIGN.md)
- [위치 데이터 수집 시스템](./ss_smarttag.md)

### 12.2 기술 문서
- [Leaflet 공식 문서](https://leafletjs.com/)
- [react-leaflet-draw 문서](https://github.com/alex3165/react-leaflet-draw)
- [GeoJSON 스펙](https://geojson.org/)
- [Haversine 공식](https://en.wikipedia.org/wiki/Haversine_formula)
- [Point-in-Polygon 알고리즘](https://en.wikipedia.org/wiki/Point_in_polygon)

### 12.3 라이브러리
- **Leaflet:** 지도 라이브러리
- **react-leaflet:** React용 Leaflet 래퍼
- **react-leaflet-draw:** 지도에서 도형 그리기
- **Turf.js:** GeoJSON 처리 및 지리 계산 (선택사항)
- **@turf/turf:** Turf.js TypeScript 버전

---

## 13. 부록

### 13.1 용어 정의

- **Geo-fence:** 지리적 경계선으로 정의된 가상의 안전 구역
- **Circle Geo-fence:** 중심점과 반경으로 정의된 원형 안전 구역
- **Polygon Geo-fence:** 여러 좌표점으로 정의된 다각형 안전 구역
- **버퍼 거리 (Buffer Distance):** GPS 오차를 고려한 추가 허용 거리
- **이탈 감지 (Exit Detection):** 환자가 안전 구역을 벗어났는지 판단

### 13.2 수식 참고

#### Haversine 공식 (거리 계산)

```
a = sin²(Δφ/2) + cos(φ1) × cos(φ2) × sin²(Δλ/2)
c = 2 × atan2(√a, √(1−a))
d = R × c

여기서:
- φ1, φ2: 두 지점의 위도 (라디안)
- Δφ: 위도 차이
- Δλ: 경도 차이
- R: 지구 반지름 (약 6,371km)
- d: 두 지점 간 거리 (km)
```

#### Point-in-Polygon (Ray Casting 알고리즘)

```
점 (x, y)가 폴리곤 내부에 있는지 판단:
1. 점에서 오른쪽으로 무한히 뻗은 반직선을 그음
2. 폴리곤의 각 변과 교차하는 횟수를 계산
3. 교차 횟수가 홀수이면 내부, 짝수이면 외부
```

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월  
**작성자:** CareLink 개발팀

