# CareLink Emergency Service 테스트 가이드

**프로젝트명:** CareLink Emergency Service  
**버전:** 1.0.0  
**작성일:** 2025년 11월

---

## 📋 목차

1. [테스트 환경 설정](#1-테스트-환경-설정)
2. [테스트 구조](#2-테스트-구조)
3. [단위 테스트](#3-단위-테스트)
4. [통합 테스트](#4-통합-테스트)
5. [API 테스트](#5-api-테스트)
6. [이벤트 테스트](#6-이벤트-테스트)
7. [테스트 실행](#7-테스트-실행)
8. [문제 해결](#8-문제-해결)

---

## 1. 테스트 환경 설정

### 1.1 필수 요구사항

- Node.js 18.0 이상
- npm (Node.js 패키지 관리자)
- Jest (테스트 프레임워크)
- Redis (이벤트 버스 테스트용)
- Supabase (데이터베이스 테스트용)

### 1.2 테스트 의존성 설치

```bash
cd carelink-emergency-service

# 테스트 의존성은 package.json에 포함되어 있음
npm install
```

### 1.3 Jest 설정

Jest 설정 파일이 필요합니다. `jest.config.js` 파일을 생성하세요:

```javascript
const nextJest = require('next/jest')

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
  ],
}

module.exports = createJestConfig(customJestConfig)
```

### 1.4 Jest Setup 파일

`jest.setup.js` 파일 생성:

```javascript
import '@testing-library/jest-dom'
```

---

## 2. 테스트 구조

```
carelink-emergency-service/
├── src/
│   ├── app/
│   │   └── api/
│   │       └── v1/
│   │           └── reports/
│   │               └── __tests__/
│   │                   └── route.test.ts
│   └── lib/
│       ├── emergency/
│       │   └── __tests__/
│       │       ├── db.test.ts
│       │       └── control-center.test.ts
│       └── events/
│           └── __tests__/
│               └── subscriber.test.ts
└── tests/
    ├── integration/
    │   └── event-flow.test.ts
    └── data/
        └── test_reports.json
```

---

## 3. 단위 테스트

### 3.1 데이터베이스 테스트

**파일:** `src/lib/emergency/__tests__/db.test.ts`

```typescript
import { createEmergencyReport, findEmergencyReportById } from '../db';

describe('Emergency Report Database', () => {
  it('should create emergency report', async () => {
    const report = await createEmergencyReport({
      patientId: '550e8400-e29b-41d4-a716-446655440000',
      userId: '660e8400-e29b-41d4-a716-446655440001',
      triggerType: 'manual',
      location: {
        latitude: 37.5665,
        longitude: 126.9780,
        accuracy: 10.0,
      },
    });

    expect(report).toBeDefined();
    expect(report.status).toBe('pending');
    expect(report.triggerType).toBe('manual');
  });

  it('should find emergency report by id', async () => {
    const report = await createEmergencyReport({...});
    const found = await findEmergencyReportById(report.id);

    expect(found).toBeDefined();
    expect(found?.id).toBe(report.id);
  });
});
```

### 3.2 관제센터 API 테스트

**파일:** `src/lib/emergency/__tests__/control-center.test.ts`

```typescript
import { submitToControlCenter } from '../control-center';

// Mock fetch
global.fetch = jest.fn();

describe('Control Center Integration', () => {
  it('should submit report to control center', async () => {
    (fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reportId: 'cc-123' }),
    });

    const report = { /* ... */ };
    const controlCenterReportId = await submitToControlCenter(report);

    expect(controlCenterReportId).toBe('cc-123');
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/reports'),
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
        }),
      })
    );
  });
});
```

---

## 4. 통합 테스트

### 4.1 이벤트 플로우 테스트

**파일:** `tests/integration/event-flow.test.ts`

```typescript
import { startEmergencyWorker } from '@/lib/events/subscriber';
import { createClient } from 'redis';

describe('Event Flow Integration', () => {
  let redisClient: any;

  beforeEach(async () => {
    redisClient = createClient({ url: 'redis://localhost:6379' });
    await redisClient.connect();
  });

  afterEach(async () => {
    await redisClient.quit();
  });

  it('should create emergency report on geofence exit', async () => {
    // 이벤트 발행
    const event = {
      type: 'geofence.exit',
      payload: {
        patientId: '550e8400-e29b-41d4-a716-446655440000',
        geoFenceId: 'geo-123',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          timestamp: new Date().toISOString(),
        },
        distance: 150,
      },
      timestamp: new Date().toISOString(),
      source: 'carelink-geofencing-service',
    };

    await redisClient.publish('geofence.exit', JSON.stringify(event));

    // 신고 생성 확인 (대기)
    await new Promise(resolve => setTimeout(resolve, 1000));

    // 신고 조회 및 확인
    const reports = await findEmergencyReports(
      '550e8400-e29b-41d4-a716-446655440000'
    );
    expect(reports.length).toBeGreaterThan(0);
  });
});
```

---

## 5. API 테스트

### 5.1 Reports API 테스트

**파일:** `src/app/api/v1/reports/__tests__/route.test.ts`

```typescript
import { GET, POST } from '../route';
import { NextRequest } from 'next/server';

// Mock database
jest.mock('@/lib/emergency/db', () => ({
  createEmergencyReport: jest.fn(),
  findEmergencyReports: jest.fn(),
}));

describe('Reports API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should return reports list', async () => {
    const { findEmergencyReports } = require('@/lib/emergency/db');
    findEmergencyReports.mockResolvedValue([
      {
        id: '1',
        patientId: 'patient-1',
        status: 'pending',
      },
    ]);

    const request = new NextRequest(
      'http://localhost:3002/api/v1/reports?patientId=patient-1'
    );

    const response = await GET(request);
    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(Array.isArray(data.reports)).toBe(true);
  });

  it('should create emergency report', async () => {
    const { createEmergencyReport } = require('@/lib/emergency/db');
    createEmergencyReport.mockResolvedValue({
      id: 'new-id',
      patientId: 'patient-1',
      status: 'pending',
    });

    const request = new NextRequest('http://localhost:3002/api/v1/reports', {
      method: 'POST',
      body: JSON.stringify({
        patientId: 'patient-1',
        userId: 'user-1',
        triggerType: 'manual',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
        },
      }),
    });

    const response = await POST(request);
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.report).toBeDefined();
  });
});
```

---

## 6. 이벤트 테스트

### 6.1 이벤트 구독자 테스트

**파일:** `src/lib/events/__tests__/subscriber.test.ts`

```typescript
import { startEmergencyWorker } from '../subscriber';
import { createClient } from 'redis';

describe('Event Subscriber', () => {
  let redisClient: any;
  let subscriber: any;

  beforeEach(async () => {
    redisClient = createClient({ url: 'redis://localhost:6379' });
    subscriber = redisClient.duplicate();
    await redisClient.connect();
    await subscriber.connect();
  });

  afterEach(async () => {
    await subscriber.quit();
    await redisClient.quit();
  });

  it('should subscribe to geofence.exit events', async () => {
    await startEmergencyWorker();

    // 이벤트 발행
    const event = {
      type: 'geofence.exit',
      payload: {
        patientId: 'patient-1',
        geoFenceId: 'geo-1',
        location: {
          latitude: 37.5665,
          longitude: 126.9780,
          timestamp: new Date().toISOString(),
        },
        distance: 150,
      },
      timestamp: new Date().toISOString(),
      source: 'test',
    };

    await redisClient.publish('geofence.exit', JSON.stringify(event));

    // 처리 대기
    await new Promise(resolve => setTimeout(resolve, 1000));
  });
});
```

---

## 7. 테스트 실행

### 7.1 모든 테스트 실행

```bash
npm test
```

### 7.2 Watch 모드

```bash
npm run test:watch
```

### 7.3 커버리지 확인

```bash
npm run test:coverage
```

### 7.4 특정 테스트만 실행

```bash
# 특정 파일만 실행
npm test -- route.test.ts

# 특정 패턴만 실행
npm test -- --testNamePattern="should create"
```

---

## 8. 문제 해결

### 8.1 테스트가 실행되지 않음

**해결 방법:**
1. Jest 설정 파일 확인
2. 테스트 파일 위치 확인 (`**/*.test.ts` 또는 `**/__tests__/**/*.ts`)
3. 의존성 설치 확인: `npm install`

### 8.2 Mock이 작동하지 않음

**해결 방법:**
1. `jest.mock()`이 `import` 전에 호출되는지 확인
2. Mock 경로가 정확한지 확인
3. `jest.clearAllMocks()` 사용

### 8.3 Redis 연결 실패

**해결 방법:**
1. Redis 서버가 실행 중인지 확인
2. 테스트용 Redis URL 확인
3. Mock Redis 사용 고려

---

**문서 버전:** 1.0  
**최종 수정일:** 2025년 11월

