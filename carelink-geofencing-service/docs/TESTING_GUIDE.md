# CareLink Geo-fencing Service 테스트 가이드

**프로젝트명:** CareLink Geo-fencing Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 개요](#1-테스트-개요)
2. [테스트 환경 설정](#2-테스트-환경-설정)
3. [단위 테스트](#3-단위-테스트)
4. [통합 테스트](#4-통합-테스트)
5. [API 테스트](#5-api-테스트)
6. [E2E 테스트](#6-e2e-테스트)
7. [성능 테스트](#7-성능-테스트)
8. [테스트 실행](#8-테스트-실행)

---

## 1. 테스트 개요

### 1.1 테스트 목적

CareLink Geo-fencing Service의 기능이 올바르게 동작하는지 검증하고, 다양한 시나리오에서 시스템이 안정적으로 작동하는지 확인합니다.

### 1.2 테스트 범위

- **Geo-fence 관리**: 생성, 조회, 수정, 삭제
- **이탈 감지**: Circle/Polygon 타입 이탈 확인
- **경보 로그**: 경보 저장 및 조회
- **이벤트 통신**: Redis Pub/Sub 이벤트 처리
- **에러 처리**: 유효성 검증 및 에러 응답

### 1.3 테스트 도구

- **Jest**: 테스트 프레임워크
- **React Testing Library**: 컴포넌트 테스트
- **Supertest**: API 테스트
- **MSW (Mock Service Worker)**: API 모킹

---

## 2. 테스트 환경 설정

### 2.1 의존성 설치

```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom
npm install --save-dev @types/jest ts-jest
npm install --save-dev supertest @types/supertest
npm install --save-dev msw
```

### 2.2 Jest 설정

**파일:** `jest.config.js`

```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Next.js 앱의 경로를 제공하여 next.config.js와 .env 파일을 로드
  dir: './',
})

// Jest에 전달할 커스텀 설정 추가
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/*.stories.{js,jsx,ts,tsx}',
  ],
}

// createJestConfig는 next/jest가 비동기적으로 Next.js를 로드할 수 있도록 이 방식을 사용합니다
module.exports = createJestConfig(customJestConfig)
```

**파일:** `jest.setup.js`

```javascript
import '@testing-library/jest-dom'
```

### 2.3 package.json 스크립트 추가

```json
{
  "scripts": {
    "test": "jest",
    "test:watch": "jest --watch",
    "test:coverage": "jest --coverage"
  }
}
```

---

## 3. 단위 테스트

### 3.1 Geo-fencing Engine 테스트

**파일:** `src/lib/geofencing/__tests__/engine.test.ts`

```typescript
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

      // 경계 밖의 위치
      const result = await checkGeofenceExit(
        geoFence,
        37.5680, // 다각형 밖
        126.9785,
        10.0
      );

      expect(result.exited).toBe(true);
    });
  });
});
```

### 3.2 유효성 검증 테스트

**파일:** `src/lib/utils/__tests__/validation.test.ts`

```typescript
import { validateGeofenceData } from '../validation';

describe('Validation', () => {
  it('should validate circle geofence data', () => {
    const data = {
      patientId: '550e8400-e29b-41d4-a716-446655440000',
      userId: '660e8400-e29b-41d4-a716-446655440001',
      name: 'Test Circle',
      type: 'circle',
      geometry: {
        type: 'Point',
        coordinates: [126.978, 37.5665],
      },
    };

    const result = validateGeofenceData(data);
    expect(result.success).toBe(true);
  });

  it('should reject invalid UUID', () => {
    const data = {
      patientId: 'invalid-uuid',
      userId: '660e8400-e29b-41d4-a716-446655440001',
      name: 'Test Circle',
      type: 'circle',
      geometry: {
        type: 'Point',
        coordinates: [126.978, 37.5665],
      },
    };

    const result = validateGeofenceData(data);
    expect(result.success).toBe(false);
  });
});
```

---

## 4. 통합 테스트

### 4.1 데이터베이스 통합 테스트

**파일:** `src/lib/geofencing/__tests__/db.integration.test.ts`

```typescript
import { createGeofence, findActiveGeofencesByPatientId } from '../db';

describe('Database Integration', () => {
  it('should create and retrieve geofence', async () => {
    const geoFence = await createGeofence({
      patientId: '550e8400-e29b-41d4-a716-446655440000',
      userId: '660e8400-e29b-41d4-a716-446655440001',
      name: 'Test Circle',
      type: 'circle',
      geometry: {
        type: 'Point',
        coordinates: [126.978, 37.5665],
      },
      isActive: true,
    });

    expect(geoFence.id).toBeDefined();
    expect(geoFence.name).toBe('Test Circle');

    const retrieved = await findActiveGeofencesByPatientId(geoFence.patientId);
    expect(retrieved.length).toBeGreaterThan(0);
  });
});
```

---

## 5. API 테스트

### 5.1 Geo-fence API 테스트

**파일:** `src/app/api/v1/geofences/__tests__/route.test.ts`

```typescript
import { GET, POST } from '../route';
import { NextRequest } from 'next/server';

describe('Geo-fence API', () => {
  it('should return geofences for patient', async () => {
    const request = new NextRequest(
      'http://localhost:3001/api/v1/geofences?patientId=550e8400-e29b-41d4-a716-446655440000'
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(Array.isArray(data.geoFences)).toBe(true);
  });

  it('should create geofence', async () => {
    const request = new NextRequest('http://localhost:3001/api/v1/geofences', {
      method: 'POST',
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        userId: '660e8400-e29b-41d4-a716-446655440001',
        name: 'Test Circle',
        type: 'circle',
        geometry: {
          type: 'Point',
          coordinates: [126.978, 37.5665],
        },
        isActive: true,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.geoFence).toBeDefined();
  });
});
```

### 5.2 위치 이탈 체크 API 테스트

**파일:** `src/app/api/v1/check/__tests__/route.test.ts`

```typescript
import { POST } from '../route';
import { NextRequest } from 'next/server';

describe('Check API', () => {
  it('should detect geofence exit', async () => {
    const request = new NextRequest('http://localhost:3001/api/v1/check', {
      method: 'POST',
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        latitude: 37.5675,
        longitude: 126.9780,
        accuracy: 10.0,
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(typeof data.exited).toBe('boolean');
  });
});
```

---

## 6. E2E 테스트

### 6.1 전체 플로우 테스트

**파일:** `e2e/geofence-flow.test.ts`

```typescript
describe('Geo-fence E2E Flow', () => {
  it('should create geofence, check exit, and create alert', async () => {
    // 1. Geo-fence 생성
    const createResponse = await fetch('http://localhost:3001/api/v1/geofences', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        userId: '660e8400-e29b-41d4-a716-446655440001',
        name: 'Test Circle',
        type: 'circle',
        geometry: {
          type: 'Point',
          coordinates: [126.978, 37.5665],
        },
        isActive: true,
      }),
    });

    const { geoFence } = await createResponse.json();

    // 2. 이탈 체크
    const checkResponse = await fetch('http://localhost:3001/api/v1/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        latitude: 37.5675, // 경계 밖
        longitude: 126.9780,
        accuracy: 10.0,
      }),
    });

    const checkData = await checkResponse.json();
    expect(checkData.exited).toBe(true);

    // 3. 경보 로그 확인
    const alertsResponse = await fetch(
      `http://localhost:3001/api/v1/alerts?patientId=550e8400-e29b-41d4-a716-446655440000`
    );
    const alertsData = await alertsResponse.json();
    expect(alertsData.alerts.length).toBeGreaterThan(0);
  });
});
```

---

## 7. 성능 테스트

### 7.1 응답 시간 테스트

```typescript
describe('Performance Tests', () => {
  it('should respond within 2 seconds', async () => {
    const startTime = Date.now();

    const response = await fetch('http://localhost:3001/api/v1/check', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        latitude: 37.5675,
        longitude: 126.9780,
        accuracy: 10.0,
      }),
    });

    const endTime = Date.now();
    const responseTime = endTime - startTime;

    expect(responseTime).toBeLessThan(2000); // 2초 이내
  });
});
```

---

## 8. 테스트 실행

### 8.1 모든 테스트 실행

```bash
npm test
```

### 8.2 Watch 모드

```bash
npm run test:watch
```

### 8.3 커버리지 확인

```bash
npm run test:coverage
```

### 8.4 특정 테스트만 실행

```bash
npm test -- engine.test.ts
```

### 8.5 CI/CD에서 실행

```yaml
# GitHub Actions 예시
name: Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - run: npm install
      - run: npm test
      - run: npm run test:coverage
```

---

## 부록

### A. 테스트 데이터

테스트에 사용할 샘플 데이터는 [테스트 데이터셋 가이드](./TEST_DATASET.md)를 참조하세요.

### B. 모킹

**Redis 모킹:**
```typescript
jest.mock('redis', () => ({
  createClient: jest.fn(() => ({
    connect: jest.fn(),
    publish: jest.fn(),
    on: jest.fn(),
  })),
}));
```

**Supabase 모킹:**
```typescript
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          data: [],
          error: null,
        })),
      })),
    })),
  })),
}));
```

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

